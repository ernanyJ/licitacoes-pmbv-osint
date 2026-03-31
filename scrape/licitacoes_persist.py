"""Persistência transacional do payload parseado (step2) no PostgreSQL."""

from __future__ import annotations

import json
from typing import Any

from sqlalchemy import text


def _raw_payload_param(raw: dict | None) -> str | None:
    """psycopg2 não adapta dict → JSONB; enviamos texto JSON e fazemos CAST no SQL."""
    if raw is None:
        return None
    return json.dumps(raw, ensure_ascii=False)


def _date_value(v: Any) -> str | None:
    if v is None or v == "":
        return None
    if isinstance(v, str):
        s = v.strip()
        if not s or s.lower() in ("não informada", "nao informada", "-"):
            return None
        if len(s) == 10 and s[4] == "-" and s[7] == "-":
            return s
    return None


def _text_value(v: Any) -> str | None:
    if v is None:
        return None
    if isinstance(v, str):
        t = v.strip()
        return t if t else None
    return str(v)


def _row_from_build_contrato(contrato: dict) -> dict[str, Any]:
    """Mapa chaves normalizadas (datas / local / valores) → colunas SQL + raw_payload."""
    datas = contrato.get("datas") or {}
    local = contrato.get("local_status_modalidade") or {}
    valores = contrato.get("valores") or {}

    date_cols = {
        "data de abertura": "data_abertura",
        "data de publicação": "data_publicacao",
        "data de homologação": "data_homologacao",
    }
    text_cols = {
        "local publicado": "local_publicado",
        "local de execução": "local_execucao",
        "status da entrega": "status_entrega",
        "situação": "situacao",
        "modalidade": "modalidade",
        "publicação da homologação": "publicacao_homologacao",
    }
    money_cols = {
        "valor estimado": "valor_estimado_centavos",
        "valor licitado": "valor_licitado_centavos",
        "valor total itens": "valor_total_itens_centavos",
    }

    out: dict[str, Any] = {
        "data_abertura": None,
        "data_publicacao": None,
        "data_homologacao": None,
        "local_publicado": None,
        "local_execucao": None,
        "status_entrega": None,
        "situacao": None,
        "modalidade": None,
        "publicacao_homologacao": None,
        "valor_estimado_centavos": None,
        "valor_licitado_centavos": None,
        "valor_total_itens_centavos": None,
    }
    unknown: dict[str, dict[str, Any]] = {
        "datas": {},
        "local_status_modalidade": {},
        "valores": {},
    }

    def merge_kv(section: dict, section_key: str) -> None:
        for k, v in section.items():
            if k in date_cols:
                col = date_cols[k]
                if out[col] is None:
                    out[col] = _date_value(v)
            elif k in text_cols:
                col = text_cols[k]
                if out[col] is None:
                    out[col] = _text_value(v)
            else:
                unknown[section_key][k] = v

    merge_kv(datas, "datas")
    merge_kv(local, "local_status_modalidade")

    for k, v in valores.items():
        if k in money_cols:
            out[money_cols[k]] = v
        else:
            unknown["valores"][k] = v

    raw_payload = None
    if any(unknown[s] for s in unknown):
        raw_payload = unknown

    out["raw_payload"] = raw_payload
    return out


def _dedupe_contratos_empresa(contratos: list | None) -> list:
    """Evita linhas duplicadas quando o portal repete o mesmo contrato."""
    seen: set[tuple[Any, ...]] = set()
    out = []
    for c in contratos or []:
        key = (
            c.get("tipo"),
            c.get("contrato"),
            c.get("assinatura"),
            c.get("valor"),
            c.get("vigencia_inicio"),
            c.get("vigencia_fim"),
        )
        if key in seen:
            continue
        seen.add(key)
        out.append(c)
    return out


def _dedupe_empresas_vencedoras(empresas: list | None) -> list[dict[str, Any]]:
    """
    Mesmo CNPJ pode aparecer mais de uma vez na página (cards duplicados).
    Uma linha por (licitacao_id, cnpj); contratos são unidos e depois deduplicados.
    """
    by_cnpj: dict[str, dict[str, Any]] = {}
    order: list[str] = []
    for emp in empresas or []:
        cnpj = (emp.get("cnpj") or "").strip()
        if not cnpj:
            continue
        if cnpj not in by_cnpj:
            by_cnpj[cnpj] = {
                "cnpj": cnpj,
                "nome": emp.get("nome"),
                "contratos": list(emp.get("contratos") or []),
            }
            order.append(cnpj)
        else:
            if not (by_cnpj[cnpj].get("nome") or "").strip() and (emp.get("nome") or "").strip():
                by_cnpj[cnpj]["nome"] = emp.get("nome")
            by_cnpj[cnpj]["contratos"].extend(emp.get("contratos") or [])
    for cnpj in order:
        by_cnpj[cnpj]["contratos"] = _dedupe_contratos_empresa(by_cnpj[cnpj]["contratos"])
    return [by_cnpj[k] for k in order]


def persist_fetch_failure(conn, licitacao_id: int, mensagem: str) -> None:
    """
    Grava linha mínima em licitacoes_detalhes para o processo sair da fila (ex.: HTTP 5xx).
    ON CONFLICT DO NOTHING evita sobrescrever detalhe já persistido com sucesso.
    """
    msg = (mensagem or "").strip()[:2000]
    conn.execute(
        text("""
        INSERT INTO licitacoes_detalhes (licitacao_id, fetch_erro, updated_at)
        VALUES (:id, :msg, CURRENT_TIMESTAMP)
        ON CONFLICT (licitacao_id) DO NOTHING
        """),
        {"id": licitacao_id, "msg": msg},
    )


def _qtd_text(v: Any) -> str | None:
    if v is None:
        return None
    if isinstance(v, int):
        return str(v)
    return str(v).strip() or None


def persist_processo(
    conn,
    licitacao_id: int,
    contrato: dict,
    empresas_vencedoras: list,
) -> None:
    """
    Substitui filhos e faz upsert em licitacoes_detalhes para licitacao_id.
    conn: transação ativa (engine.begin()).
    """
    det = _row_from_build_contrato(contrato)

    conn.execute(
        text("DELETE FROM licitacao_unidades_gestoras WHERE licitacao_id = :id"),
        {"id": licitacao_id},
    )
    conn.execute(
        text("DELETE FROM licitacao_itens WHERE licitacao_id = :id"),
        {"id": licitacao_id},
    )
    conn.execute(
        text("DELETE FROM licitacao_fiscais WHERE licitacao_id = :id"),
        {"id": licitacao_id},
    )
    conn.execute(
        text("DELETE FROM licitacao_empresas_vencedoras WHERE licitacao_id = :id"),
        {"id": licitacao_id},
    )

    upsert_det = text("""
        INSERT INTO licitacoes_detalhes (
            licitacao_id,
            data_abertura, data_publicacao, local_publicado, local_execucao,
            status_entrega, situacao, modalidade, data_homologacao, publicacao_homologacao,
            valor_estimado_centavos, valor_licitado_centavos, valor_total_itens_centavos,
            raw_payload, fetch_erro, updated_at
        ) VALUES (
            :licitacao_id,
            :data_abertura, :data_publicacao, :local_publicado, :local_execucao,
            :status_entrega, :situacao, :modalidade, :data_homologacao, :publicacao_homologacao,
            :valor_estimado_centavos, :valor_licitado_centavos, :valor_total_itens_centavos,
            CAST(:raw_payload AS JSONB),
            NULL,
            CURRENT_TIMESTAMP
        )
        ON CONFLICT (licitacao_id) DO UPDATE SET
            data_abertura = EXCLUDED.data_abertura,
            data_publicacao = EXCLUDED.data_publicacao,
            local_publicado = EXCLUDED.local_publicado,
            local_execucao = EXCLUDED.local_execucao,
            status_entrega = EXCLUDED.status_entrega,
            situacao = EXCLUDED.situacao,
            modalidade = EXCLUDED.modalidade,
            data_homologacao = EXCLUDED.data_homologacao,
            publicacao_homologacao = EXCLUDED.publicacao_homologacao,
            valor_estimado_centavos = EXCLUDED.valor_estimado_centavos,
            valor_licitado_centavos = EXCLUDED.valor_licitado_centavos,
            valor_total_itens_centavos = EXCLUDED.valor_total_itens_centavos,
            raw_payload = EXCLUDED.raw_payload,
            fetch_erro = NULL,
            updated_at = CURRENT_TIMESTAMP
    """)

    conn.execute(
        upsert_det,
        {
            "licitacao_id": licitacao_id,
            "data_abertura": det["data_abertura"],
            "data_publicacao": det["data_publicacao"],
            "local_publicado": det["local_publicado"],
            "local_execucao": det["local_execucao"],
            "status_entrega": det["status_entrega"],
            "situacao": det["situacao"],
            "modalidade": det["modalidade"],
            "data_homologacao": det["data_homologacao"],
            "publicacao_homologacao": det["publicacao_homologacao"],
            "valor_estimado_centavos": det["valor_estimado_centavos"],
            "valor_licitado_centavos": det["valor_licitado_centavos"],
            "valor_total_itens_centavos": det["valor_total_itens_centavos"],
            "raw_payload": _raw_payload_param(det["raw_payload"]),
        },
    )

    ins_unidade = text("""
        INSERT INTO licitacao_unidades_gestoras (licitacao_id, ordem, sigla, nome)
        VALUES (:licitacao_id, :ordem, :sigla, :nome)
    """)
    for u in contrato.get("unidades_gestoras") or []:
        conn.execute(
            ins_unidade,
            {
                "licitacao_id": licitacao_id,
                "ordem": u.get("ordem"),
                "sigla": u.get("sigla"),
                "nome": u.get("nome"),
            },
        )

    ins_item = text("""
        INSERT INTO licitacao_itens (
            licitacao_id, objeto, tipo, fonte_recurso, unidade, qtd,
            valor_item_centavos, total_centavos
        ) VALUES (
            :licitacao_id, :objeto, :tipo, :fonte_recurso, :unidade, :qtd,
            :valor_item_centavos, :total_centavos
        )
    """)
    for it in contrato.get("itens") or []:
        conn.execute(
            ins_item,
            {
                "licitacao_id": licitacao_id,
                "objeto": it.get("objeto"),
                "tipo": it.get("tipo"),
                "fonte_recurso": it.get("fonte_recurso"),
                "unidade": it.get("unidade"),
                "qtd": _qtd_text(it.get("qtd")),
                "valor_item_centavos": it.get("valor_item"),
                "total_centavos": it.get("total"),
            },
        )

    ins_fiscal = text("""
        INSERT INTO licitacao_fiscais (
            licitacao_id, matricula, nome, fiscal_tipo, n_portaria, diario_oficial
        ) VALUES (
            :licitacao_id, :matricula, :nome, :fiscal_tipo, :n_portaria, :diario_oficial
        )
    """)
    for f in contrato.get("fiscais") or []:
        conn.execute(
            ins_fiscal,
            {
                "licitacao_id": licitacao_id,
                "matricula": f.get("matricula"),
                "nome": f.get("nome"),
                "fiscal_tipo": f.get("fiscal_tipo"),
                "n_portaria": f.get("n_portaria"),
                "diario_oficial": f.get("diario_oficial"),
            },
        )

    ins_emp = text("""
        INSERT INTO licitacao_empresas_vencedoras (licitacao_id, cnpj, nome)
        VALUES (:licitacao_id, :cnpj, :nome)
        RETURNING id
    """)
    ins_contrato = text("""
        INSERT INTO licitacao_empresa_contratos (
            licitacao_empresa_id, tipo, contrato, assinatura,
            valor_centavos, vigencia_inicio, vigencia_fim
        ) VALUES (
            :licitacao_empresa_id, :tipo, :contrato, :assinatura,
            :valor_centavos, :vigencia_inicio, :vigencia_fim
        )
    """)

    empresas = _dedupe_empresas_vencedoras(empresas_vencedoras)
    for emp in empresas:
        cnpj = (emp.get("cnpj") or "").strip()
        if not cnpj:
            continue
        row = conn.execute(
            ins_emp,
            {
                "licitacao_id": licitacao_id,
                "cnpj": cnpj,
                "nome": emp.get("nome"),
            },
        ).fetchone()
        if not row:
            continue
        empresa_id = row[0]
        for c in emp.get("contratos") or []:
            conn.execute(
                ins_contrato,
                {
                    "licitacao_empresa_id": empresa_id,
                    "tipo": c.get("tipo"),
                    "contrato": c.get("contrato"),
                    "assinatura": c.get("assinatura"),
                    "valor_centavos": c.get("valor"),
                    "vigencia_inicio": c.get("vigencia_inicio"),
                    "vigencia_fim": c.get("vigencia_fim"),
                },
            )
