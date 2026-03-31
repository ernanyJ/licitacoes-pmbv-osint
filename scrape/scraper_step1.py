import os
import re
import time
from decimal import ROUND_HALF_UP, Decimal, InvalidOperation

import env  # noqa: F401 — repo-root `.env`
import httpx
from bs4 import BeautifulSoup
from sqlalchemy import create_engine, text

from licitacoes_db import ensure_licitacoes_table, ensure_progress_table

# Primeiro passo: coletamos o resumo e o id de cada licitação.

ROOT_URL = "https://transparencia.boavista.rr.gov.br/contratos-e-licitacoes"
DATABASE_URL = os.environ.get(
    "DATABASE_URL",
    "postgresql://app:app@localhost:5432/app",
)
REQUEST_DELAY_SEC = 1.5
CURRENT_STEP = 1
HTTP_TIMEOUT_SEC = 30.0

engine = create_engine(DATABASE_URL)

headers = {
    "User-Agent": "Mozilla/5.0",
}


def clean(s):
    return " ".join(s.split())


def clean_money(s):
    # Reais em formato BR → centavos (inteiro).
    if not s or not str(s).strip():
        return None
    t = clean(s.replace("R$", "")).replace(" ", "")
    if not t or t == "-":
        return None
    t = t.replace(".", "").replace(",", ".")
    try:
        reais = Decimal(t)
        return int((reais * 100).quantize(Decimal("1"), rounding=ROUND_HALF_UP))
    except InvalidOperation:
        return None


def parse_page_rows(soup):
    items = []
    tbody = soup.find("tbody")
    lines = tbody.find_all("tr") if tbody else []
    for line in lines:
        data_abertura_el = line.find("th")
        cells = line.find_all("td")

        if len(cells) < 5:
            continue

        data_abertura = clean(data_abertura_el.text) if data_abertura_el else None
        if data_abertura == "31/12/1969":
            data_abertura = None

        onclick = line.get("onclick") or ""
        m = re.search(r"/processo/(\d+)", onclick)
        processo_id = int(m.group(1)) if m else None

        item = {
            "id": processo_id,
            "data_abertura": data_abertura,
            "objeto": clean(cells[0].text),
            "modalidade": clean(cells[1].text),
            "n_processo": clean(cells[2].text),
            "valor": clean_money(cells[3].text),
            "situacao_licitacao": clean(cells[4].text),
        }
        items.append(item)
    return lines, items


def main():
    with engine.connect() as conn:
        ensure_progress_table(conn, default_step=CURRENT_STEP)
        conn.commit()
        row = conn.execute(
            text("SELECT last_processed_page FROM licitacoes_progress WHERE id = 1")
        ).fetchone()
        last_processed = int(row[0] or 0) if row else 0

    next_page = last_processed + 1
    print(
        f"resume: last_processed_page={last_processed}, starting_page={next_page}, delay={REQUEST_DELAY_SEC}s"
    )

    with engine.connect() as conn:
        ensure_licitacoes_table(conn)
        conn.commit()

    insert_sql = text(
        """
        INSERT INTO licitacoes (id, data_abertura, objeto, modalidade, n_processo, valor, situacao_licitacao)
        VALUES (:id, :data_abertura, :objeto, :modalidade, :n_processo, :valor, :situacao_licitacao)
        ON CONFLICT (id) DO NOTHING
        """
    )
    update_progress_sql = text(
        """
        UPDATE licitacoes_progress
        SET current_step = :step, last_processed_page = :page
        WHERE id = 1
        """
    )

    with httpx.Client(timeout=HTTP_TIMEOUT_SEC, headers=headers) as client:
        page = next_page
        while True:
            r = client.get(f"{ROOT_URL}?page={page}")
            r.raise_for_status()
            soup = BeautifulSoup(r.text, "lxml")
            lines, items = parse_page_rows(soup)

            if len(lines) == 0:
                print(f"done: empty page (page={page})")
                break

            inserted = 0
            skipped_no_id = 0
            with engine.begin() as conn:
                for item in items:
                    if item["id"] is None:
                        skipped_no_id += 1
                        continue
                    res = conn.execute(insert_sql, item)
                    inserted += res.rowcount or 0
                conn.execute(
                    update_progress_sql, {"step": CURRENT_STEP, "page": page}
                )

            log_line = f"page {page}: parsed {len(items)} rows, inserted {inserted}"
            if skipped_no_id:
                log_line += f", skipped_no_id {skipped_no_id}"
            print(log_line)

            page += 1
            time.sleep(REQUEST_DELAY_SEC)


if __name__ == "__main__":
    main()
