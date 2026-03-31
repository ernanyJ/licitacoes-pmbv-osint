import { Prisma } from "../../../generated/prisma/client";
import { prisma } from "../../config/prisma";
import type { ResolvedTimeseriesQuery } from "../unidade-gestora/timeseries-query";

const THRESHOLD_GRANDE_LICITACAO = 5_000_000_000n;

/**
 * Mesma noção de "data de abertura" usada em unidade-gestora/timeseries (para filtros por período).
 */
const LIC_ABERTURA_SUBQUERY = Prisma.sql`
    SELECT
        l.id AS licitacao_id,
        COALESCE(
            ld.data_abertura::date,
            CASE
                WHEN l.data_abertura ~ '^[0-9]{2}/[0-9]{2}/[0-9]{4}$'
                THEN to_date(NULLIF(TRIM(l.data_abertura), ''), 'DD/MM/YYYY')
            END
        ) AS abertura
    FROM licitacoes l
    LEFT JOIN licitacoes_detalhes ld ON ld.licitacao_id = l.id
`;

export async function countLicitacoesAbertasNoPeriodo(
    from: string,
    to: string,
): Promise<number> {
    const rows = await prisma.$queryRaw<[{ c: bigint }]>`
        WITH lic_abertura AS (${LIC_ABERTURA_SUBQUERY})
        SELECT COUNT(*)::bigint AS c
        FROM lic_abertura
        WHERE abertura IS NOT NULL
          AND abertura >= ${from}::date
          AND abertura <= ${to}::date
    `;
    return Number(rows[0]?.c ?? 0n);
}

export async function countDetalhesNoPeriodo(
    from: string,
    to: string,
): Promise<number> {
    const rows = await prisma.$queryRaw<[{ c: bigint }]>`
        WITH lic_abertura AS (${LIC_ABERTURA_SUBQUERY})
        SELECT COUNT(*)::bigint AS c
        FROM licitacoes_detalhes ld
        INNER JOIN lic_abertura la ON la.licitacao_id = ld.licitacao_id
        WHERE la.abertura IS NOT NULL
          AND la.abertura >= ${from}::date
          AND la.abertura <= ${to}::date
    `;
    return Number(rows[0]?.c ?? 0n);
}

export async function countDetalhesComErroFetchNoPeriodo(
    from: string,
    to: string,
): Promise<number> {
    const rows = await prisma.$queryRaw<[{ c: bigint }]>`
        WITH lic_abertura AS (${LIC_ABERTURA_SUBQUERY})
        SELECT COUNT(*)::bigint AS c
        FROM licitacoes_detalhes ld
        INNER JOIN lic_abertura la ON la.licitacao_id = ld.licitacao_id
        WHERE ld.fetch_erro IS NOT NULL
          AND la.abertura IS NOT NULL
          AND la.abertura >= ${from}::date
          AND la.abertura <= ${to}::date
    `;
    return Number(rows[0]?.c ?? 0n);
}

export type TopContratoRow = {
    cnpj: string;
    nome: string;
    totalContratos: number;
    totalValorCentavos: number;
};

export async function findTopByContractCountInPeriod(
    from: string,
    to: string,
    limit: number,
): Promise<TopContratoRow[]> {
    type RawRow = {
        cnpj: string;
        nome: string | null;
        total_contratos: bigint;
        total_valor_centavos: bigint;
    };

    const rows = await prisma.$queryRaw<RawRow[]>`
        WITH contr_data AS (
            SELECT
                c.id,
                lew.licitacao_id,
                COALESCE(
                    CASE
                        WHEN c.assinatura ~ '^[0-9]{2}/[0-9]{2}/[0-9]{4}$'
                        THEN to_date(NULLIF(TRIM(c.assinatura), ''), 'DD/MM/YYYY')
                    END,
                    c.vigencia_inicio
                ) AS contrato_data,
                c.valor_centavos
            FROM licitacao_empresa_contratos c
            INNER JOIN licitacao_empresas_vencedoras lew ON lew.id = c.licitacao_empresa_id
        )
        SELECT
            e.cnpj,
            MAX(e.nome) AS nome,
            COUNT(c.id)::bigint AS total_contratos,
            COALESCE(SUM(c.valor_centavos), 0)::bigint AS total_valor_centavos
        FROM licitacao_empresas_vencedoras e
        INNER JOIN licitacao_empresa_contratos c ON c.licitacao_empresa_id = e.id
        INNER JOIN contr_data cd ON cd.id = c.id
        WHERE cd.contrato_data IS NOT NULL
          AND cd.contrato_data >= ${from}::date
          AND cd.contrato_data <= ${to}::date
        GROUP BY e.cnpj
        ORDER BY
            COUNT(c.id) DESC,
            COALESCE(SUM(c.valor_centavos), 0) DESC,
            e.cnpj ASC
        LIMIT ${limit}
    `;

    return rows.map((row) => ({
        cnpj: row.cnpj,
        nome: row.nome ?? "",
        totalContratos: Number(row.total_contratos),
        totalValorCentavos: Number(row.total_valor_centavos),
    }));
}

export type TopValorLicitadoRow = {
    nome: string;
    cnpj: string;
    totalValorLicitadoCentavos: number;
};

export async function findTopByLicitacaoValorInPeriod(
    from: string,
    to: string,
    limit: number,
): Promise<TopValorLicitadoRow[]> {
    type RawRow = {
        nome: string | null;
        cnpj: string | null;
        total_valor_licitado_centavos: bigint;
    };

    const rows = await prisma.$queryRaw<RawRow[]>`
        WITH lic_abertura AS (${LIC_ABERTURA_SUBQUERY})
        SELECT
            lev.nome,
            MAX(lev.cnpj) AS cnpj,
            COALESCE(SUM(ld.valor_licitado_centavos), 0)::bigint
                AS total_valor_licitado_centavos
        FROM licitacoes_detalhes ld
        INNER JOIN licitacao_empresas_vencedoras lev
            ON lev.licitacao_id = ld.licitacao_id
        INNER JOIN lic_abertura la ON la.licitacao_id = ld.licitacao_id
        WHERE la.abertura IS NOT NULL
          AND la.abertura >= ${from}::date
          AND la.abertura <= ${to}::date
          AND (
              COALESCE(ld.valor_estimado_centavos, 0) > ${THRESHOLD_GRANDE_LICITACAO}
              OR COALESCE(ld.valor_licitado_centavos, 0) > ${THRESHOLD_GRANDE_LICITACAO}
          )
        GROUP BY lev.nome
        ORDER BY
            COALESCE(SUM(ld.valor_licitado_centavos), 0) DESC NULLS LAST,
            lev.nome ASC
        LIMIT ${limit}
    `;

    return rows.map((row) => ({
        nome: row.nome ?? "",
        cnpj: row.cnpj ?? "",
        totalValorLicitadoCentavos: Number(row.total_valor_licitado_centavos),
    }));
}

export type RatioRow = {
    licitacao_id: number;
    ratio: number;
    valor_estimado_centavos: bigint;
    valor_licitado_centavos: bigint;
};

export async function findTopRatioLicitadoSobreEstimadoInPeriod(
    from: string,
    to: string,
    limit: number,
): Promise<RatioRow[]> {
    return prisma.$queryRaw<RatioRow[]>`
        WITH lic_abertura AS (${LIC_ABERTURA_SUBQUERY})
        SELECT
            ld.licitacao_id,
            (ld.valor_licitado_centavos::numeric
                / NULLIF(ld.valor_estimado_centavos::numeric, 0))::float8 AS ratio,
            ld.valor_estimado_centavos,
            ld.valor_licitado_centavos
        FROM licitacoes_detalhes ld
        INNER JOIN lic_abertura la ON la.licitacao_id = ld.licitacao_id
        WHERE ld.valor_estimado_centavos IS NOT NULL
          AND ld.valor_estimado_centavos > 0
          AND ld.valor_licitado_centavos IS NOT NULL
          AND la.abertura IS NOT NULL
          AND la.abertura >= ${from}::date
          AND la.abertura <= ${to}::date
        ORDER BY
            (ld.valor_licitado_centavos::numeric
                / ld.valor_estimado_centavos::numeric) DESC
        LIMIT ${limit}
    `;
}

export function cacheKeyForPeriod(
    period: Pick<ResolvedTimeseriesQuery, "from" | "to">,
): string {
    return `${period.from}|${period.to}`;
}
