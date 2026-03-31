import argparse
import json
import os
import re
import sys
import time
from datetime import datetime

import env  # noqa: F401 — repo-root `.env`
import httpx
from bs4 import BeautifulSoup
from sqlalchemy import create_engine, text

from licitacoes_db import ensure_licitacoes_table, ensure_progress_table, ensure_step2_tables
from licitacoes_persist import persist_fetch_failure, persist_processo

BASE_URL = "https://transparencia.boavista.rr.gov.br/contratos-e-licitacoes"

DATABASE_URL = os.environ.get(
    "DATABASE_URL",
    "postgresql://app:app@localhost:5432/app",
)
CURRENT_STEP = 2
# Pausa entre requisições (evita taxa agressiva no servidor / bloqueios). Ajuste com --delay.
REQUEST_DELAY_SEC = 0.2
HTTP_TIMEOUT_SEC = 30.0

engine = create_engine(DATABASE_URL)

headers = {
    "User-Agent": "Mozilla/5.0",
}


def processo_url(processo_id: int) -> str:
    return f"{BASE_URL}/processo/{processo_id}"

_DATE_ONLY = re.compile(r"^\d{2}/\d{2}/\d{4}$")


def normalize_cnpj(value):
    if not value:
        return None
    return value.replace(".", "").replace("/", "").replace("-", "")


def normalize_money(value):
    if not value:
        return None
    s = value.replace("R$", "").strip()
    if not s:
        return None
    # Nested markup can concatenate the same figure many times; use first token.
    first = s.split()[0]
    if "," in first:
        normalized = first.replace(".", "").replace(",", ".")
    else:
        normalized = first
    try:
        return int(round(float(normalized) * 100))
    except ValueError:
        return None


def normalize_date(value):
    if not value:
        return None
    return datetime.strptime(value, "%d/%m/%Y").strftime("%Y-%m-%d")


def maybe_normalize_date_value(value):
    if not value:
        return value
    s = value.strip()
    if _DATE_ONLY.match(s):
        return normalize_date(s)
    return value


# vigência em formato 29/07/2025 - 28/07/2026 , retornar [DATA_INICIO, DATA_FIM]
def normalize_vigencia(value):
    if not value:
        return None
    return [
        datetime.strptime(value.split(" - ")[0], "%d/%m/%Y").strftime("%Y-%m-%d"),
        datetime.strptime(value.split(" - ")[1], "%d/%m/%Y").strftime("%Y-%m-%d"),
    ]


def normalize_label_key(label):
    if not label:
        return ""
    s = label.strip().rstrip(":").strip()
    s = re.sub(r"\s+", " ", s)
    return s.lower()


def collect_key_value_pairs_from_table(table):
    """Pares rótulo/valor na ordem do documento; inclui <td> fora de <tr> (HTML quebrado)."""
    if not table:
        return []
    tbody = table.find("tbody")
    root = tbody if tbody else table
    tds = root.find_all("td")
    pairs = []
    for i in range(0, len(tds), 2):
        if i + 1 < len(tds):
            k = tds[i].get_text(strip=True)
            v = tds[i + 1].get_text(strip=True)
            pairs.append((k, v))
    return pairs


def parse_itens_header_to_key(header_text):
    h = normalize_label_key(header_text)
    mapping = {
        "objeto": "objeto",
        "tipo": "tipo",
        "fonte de recurso": "fonte_recurso",
        "unidade": "unidade",
        "qtd": "qtd",
        "valor item": "valor_item",
        "total": "total",
    }
    return mapping.get(h, h.replace(" ", "_"))


def parse_int_maybe(s):
    if not s:
        return None
    t = s.strip().replace(".", "").replace(",", "")
    try:
        return int(t)
    except ValueError:
        return s.strip()


def parse_itens_table(table):
    thead = table.find("thead")
    if not thead:
        return []
    ths = thead.find_all("th")
    keys = [parse_itens_header_to_key(th.get_text(strip=True)) for th in ths]
    rows_out = []
    for tr in table.select("tbody tr"):
        tds = tr.find_all("td")
        if len(tds) != len(keys):
            continue
        row = {}
        for key, td in zip(keys, tds):
            text = td.get_text(strip=True)
            if key in ("valor_item", "total"):
                row[key] = normalize_money(text)
            elif key == "qtd":
                row[key] = parse_int_maybe(text)
            else:
                row[key] = text
        rows_out.append(row)
    return rows_out


def parse_unidades_table(table):
    out = []
    tbody = table.find("tbody")
    if not tbody:
        return out
    for tr in tbody.find_all("tr"):
        tds = tr.find_all("td")
        if len(tds) < 3:
            continue
        out.append({
            "ordem": tds[0].get_text(strip=True),
            "sigla": tds[1].get_text(strip=True),
            "nome": tds[2].get_text(strip=True),
        })
    return out


def parse_fiscais_table(table):
    tbody = table.find("tbody")
    if not tbody:
        return []
    rows = tbody.find_all("tr")
    if not rows:
        return []
    start = 0
    first_text = rows[0].get_text(" ", strip=True).upper()
    if "MATRÍCULA" in first_text and "FISCAL" in first_text:
        start = 1
    out = []
    for row in rows[start:]:
        cols = row.find_all("td")
        if len(cols) < 4:
            continue
        cell0 = cols[0]
        strong = cell0.find("strong")
        matricula = strong.get_text(strip=True) if strong else ""
        nome = cell0.get_text(" ", strip=True)
        if strong:
            nome = nome.replace(strong.get_text(strip=True), "", 1).strip()
        out.append({
            "matricula": matricula,
            "nome": nome,
            "fiscal_tipo": cols[1].get_text(strip=True),
            "n_portaria": cols[2].get_text(strip=True),
            "diario_oficial": cols[3].get_text(strip=True),
        })
    return out


def get_empresas(soup):
    winner_cards = soup.select("div.m-3.border-2.rounded-xl")
    empresas = []
    if winner_cards:
        for card in winner_cards:
            cnpj = card.select_one("span.font-bold.text-xl").get_text(strip=True)
            nome = card.select_one("span.text-base").get_text(strip=True)

            contratos = []

            rows = card.select("table tbody tr")

            for row in rows[1:]:
                cols = row.find_all("td")
                if len(cols) < 6:
                    continue
                vig = normalize_vigencia(cols[5].get_text(strip=True))
                contrato = {
                    "tipo": cols[1].get_text(strip=True),
                    "contrato": cols[2].get_text(strip=True),
                    "assinatura": cols[3].get_text(strip=True),
                    "valor": normalize_money(cols[4].get_text(strip=True)),
                    "vigencia_inicio": vig[0] if vig else None,
                    "vigencia_fim": vig[1] if vig else None,
                }

                contratos.append(contrato)

            empresas.append({
                "cnpj": normalize_cnpj(cnpj),
                "nome": nome,
                "contratos": contratos,
            })
    return empresas


# table 0 = datas (chave : valor), pode ter 0 rows mas sempre está presente
# table 1 = local, status, situação e modalidade (chave : valor)
# table 2 = valores (chave : valor; vocabulário fixo, alguns rótulos só em certos processos)
# table 3 = unidade gestora: ordem, sigla, nome secretaria. Pode ser vazia.
# table 4 = itens (Objeto, Tipo, Fonte de Recurso, Unidade, Qtd, Valor Item, Total)
# table 5 = fiscais (MATRÍCULA / NOME, FISCAL, Nº PORTARIA, DIÁRIO OFICIAL), pode ter 0 rows
# Tabelas com índice >= 6 (ex.: contratos duplicados, histórico) não entram no objeto principal;
# contratos por empresa permanecem em empresas_vencedoras via get_empresas.


def build_contrato(soup):
    tables = soup.find_all("table")

    def tbl(i):
        return tables[i] if i < len(tables) else None

    datas = {}
    local_status_modalidade = {}
    valores = {}

    if tbl(0):
        for k, v in collect_key_value_pairs_from_table(tbl(0)):
            key = normalize_label_key(k) or k
            datas[key] = maybe_normalize_date_value(v)

    if tbl(1):
        for k, v in collect_key_value_pairs_from_table(tbl(1)):
            key = normalize_label_key(k) or k
            local_status_modalidade[key] = v

    if tbl(2):
        for k, v in collect_key_value_pairs_from_table(tbl(2)):
            key = normalize_label_key(k) or k
            valores[key] = normalize_money(v)

    unidades_gestoras = parse_unidades_table(tbl(3)) if tbl(3) else []
    itens = parse_itens_table(tbl(4)) if tbl(4) else []
    fiscais = parse_fiscais_table(tbl(5)) if tbl(5) else []

    return {
        "datas": datas,
        "local_status_modalidade": local_status_modalidade,
        "valores": valores,
        "unidades_gestoras": unidades_gestoras,
        "itens": itens,
        "fiscais": fiscais,
    }


def fetch_processo(url: str, client: httpx.Client | None = None) -> BeautifulSoup:
    if client is None:
        r = httpx.get(url, headers=headers, timeout=HTTP_TIMEOUT_SEC)
    else:
        r = client.get(url)
    r.raise_for_status()
    return BeautifulSoup(r.text, "lxml")


SELECT_NEXT_MISSING = text("""
    SELECT l.id
    FROM licitacoes l
    LEFT JOIN licitacoes_detalhes d ON l.id = d.licitacao_id
    WHERE d.licitacao_id IS NULL
    ORDER BY l.id ASC
    LIMIT 1
""")

UPDATE_PROGRESS = text("""
    UPDATE licitacoes_progress
    SET current_step = :step, last_processed_licitacao_id = :lid
    WHERE id = 1
""")


def run_fetch_and_persist(
    client: httpx.Client,
    conn,
    licitacao_id: int,
) -> None:
    soup = fetch_processo(processo_url(licitacao_id), client=client)
    contrato = build_contrato(soup)
    empresas = get_empresas(soup)
    persist_processo(conn, licitacao_id, contrato, empresas)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Detalhes de processos (step2): fetch, parse e gravação no PostgreSQL."
    )
    parser.add_argument(
        "--json",
        type=int,
        metavar="ID",
        help="Apenas buscar e imprimir JSON do processo (sem banco)",
    )
    parser.add_argument(
        "--once",
        action="store_true",
        help="Processar apenas o próximo processo sem detalhe e sair",
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=None,
        help="Máximo de processos a persistir nesta execução (padrão: sem limite)",
    )
    parser.add_argument(
        "--delay",
        type=float,
        default=None,
        metavar="SEC",
        help=(
            "Segundos de espera após cada persistência bem-sucedida antes da próxima requisição "
            f"(padrão: {REQUEST_DELAY_SEC})"
        ),
    )
    args = parser.parse_args(argv)

    if args.json is not None:
        with httpx.Client(timeout=HTTP_TIMEOUT_SEC, headers=headers) as client:
            soup = fetch_processo(processo_url(args.json), client=client)
        payload = {
            "contrato": build_contrato(soup),
            "empresas_vencedoras": get_empresas(soup),
        }
        print(json.dumps(payload, ensure_ascii=False, indent=2))
        return 0

    with engine.connect() as conn:
        ensure_progress_table(conn, default_step=CURRENT_STEP)
        ensure_licitacoes_table(conn)
        ensure_step2_tables(conn)
        conn.commit()

    limit = 1 if args.once else args.limit
    delay_sec = REQUEST_DELAY_SEC if args.delay is None else args.delay
    processed = 0

    with httpx.Client(timeout=HTTP_TIMEOUT_SEC, headers=headers) as client:
        while limit is None or processed < limit:
            with engine.connect() as conn:
                row = conn.execute(SELECT_NEXT_MISSING).fetchone()
            if not row:
                print("done: no licitacao without details")
                break
            licitacao_id = int(row[0])
            try:
                with engine.begin() as conn:
                    run_fetch_and_persist(client, conn, licitacao_id)
                    conn.execute(
                        UPDATE_PROGRESS,
                        {"step": CURRENT_STEP, "lid": licitacao_id},
                    )
            except httpx.HTTPStatusError as e:
                code = e.response.status_code if e.response is not None else 0
                if code >= 500:
                    with engine.begin() as conn:
                        persist_fetch_failure(
                            conn,
                            licitacao_id,
                            f"HTTP {code} {getattr(e.response, 'reason_phrase', '') if e.response else ''}",
                        )
                        conn.execute(
                            UPDATE_PROGRESS,
                            {"step": CURRENT_STEP, "lid": licitacao_id},
                        )
                    processed += 1
                    print(
                        f"skip: licitacao_id={licitacao_id} server error HTTP {code} ({processed})",
                        file=sys.stderr,
                    )
                else:
                    print(f"error licitacao_id={licitacao_id}: {e}", file=sys.stderr)
                    return 1
            except Exception as e:
                print(f"error licitacao_id={licitacao_id}: {e}", file=sys.stderr)
                return 1
            else:
                processed += 1
                print(f"ok: licitacao_id={licitacao_id} persisted ({processed})")
            if delay_sec > 0:
                time.sleep(delay_sec)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
