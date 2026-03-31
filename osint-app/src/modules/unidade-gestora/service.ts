import { Prisma } from "../../../generated/prisma/client";
import { prisma } from "../../config/prisma";
import type { TimeseriesGranularityModel } from "./model";

export type UnidadeGestoraTimeseriesParams = {
    from: string;
    to: string;
    granularity: TimeseriesGranularityModel;
    unidadeGestoraId?: number;
};

function truncLiteral(
    granularity: TimeseriesGranularityModel,
): Prisma.Sql {
    switch (granularity) {
        case "day":
            return Prisma.raw("'day'");
        case "month":
            return Prisma.raw("'month'");
        case "year":
            return Prisma.raw("'year'");
        default: {
            const _exhaustive: never = granularity;
            return _exhaustive;
        }
    }
}

function bigintToSafeNumber(v: bigint | null | undefined): number {
    if (v == null) return 0;
    if (
        v > BigInt(Number.MAX_SAFE_INTEGER) ||
        v < BigInt(Number.MIN_SAFE_INTEGER)
    ) {
        return Number(v);
    }
    return Number(v);
}

export const unidadeGestoraService = {
    getTimeseries: async (params: UnidadeGestoraTimeseriesParams) => {
        const { from, to, granularity, unidadeGestoraId } = params;
        const trunc = truncLiteral(granularity);
        const ugFilter =
            unidadeGestoraId != null
                ? Prisma.sql`AND ug.id = ${unidadeGestoraId}`
                : Prisma.empty;

        type Row = {
            period: Date;
            ug_id: number;
            sigla: string | null;
            nome: string | null;
            licitacoes_abertas: bigint | null;
            contratos_no_periodo: bigint | null;
            valor_gasto_centavos: bigint | null;
        };

        const rows = await prisma.$queryRaw<Row[]>`
            WITH lic_abertura AS (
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
            ),
            lic_bucket AS (
                SELECT
                    date_trunc(${trunc}, la.abertura)::date AS period,
                    ug.id AS ug_id,
                    MAX(ug.sigla) AS sigla,
                    MAX(ug.nome) AS nome,
                    COUNT(DISTINCT la.licitacao_id)::bigint AS licitacoes_abertas
                FROM licitacao_unidades_gestoras ug
                INNER JOIN lic_abertura la ON la.licitacao_id = ug.licitacao_id
                WHERE la.abertura IS NOT NULL
                  AND la.abertura >= ${from}::date
                  AND la.abertura <= ${to}::date
                  ${ugFilter}
                GROUP BY date_trunc(${trunc}, la.abertura)::date, ug.id
            ),
            contr_data AS (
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
            ),
            contr_bucket AS (
                SELECT
                    date_trunc(${trunc}, cd.contrato_data)::date AS period,
                    ug.id AS ug_id,
                    MAX(ug.sigla) AS sigla,
                    MAX(ug.nome) AS nome,
                    COUNT(cd.id)::bigint AS contratos_no_periodo,
                    COALESCE(SUM(cd.valor_centavos), 0)::bigint AS valor_gasto_centavos
                FROM licitacao_unidades_gestoras ug
                INNER JOIN contr_data cd ON cd.licitacao_id = ug.licitacao_id
                WHERE cd.contrato_data IS NOT NULL
                  AND cd.contrato_data >= ${from}::date
                  AND cd.contrato_data <= ${to}::date
                  ${ugFilter}
                GROUP BY date_trunc(${trunc}, cd.contrato_data)::date, ug.id
            )
            SELECT
                COALESCE(lb.period, cb.period) AS period,
                COALESCE(lb.ug_id, cb.ug_id) AS ug_id,
                COALESCE(lb.sigla, cb.sigla) AS sigla,
                COALESCE(lb.nome, cb.nome) AS nome,
                COALESCE(lb.licitacoes_abertas, 0)::bigint AS licitacoes_abertas,
                COALESCE(cb.contratos_no_periodo, 0)::bigint AS contratos_no_periodo,
                COALESCE(cb.valor_gasto_centavos, 0)::bigint AS valor_gasto_centavos
            FROM lic_bucket lb
            FULL OUTER JOIN contr_bucket cb
                ON lb.period = cb.period AND lb.ug_id = cb.ug_id
            ORDER BY period ASC, ug_id ASC
        `;

        return rows.map((row) => ({
            period: row.period.toISOString().slice(0, 10),
            unidadeGestoraId: row.ug_id,
            sigla: row.sigla ?? "",
            nome: row.nome ?? "",
            valorGastoCentavos: bigintToSafeNumber(row.valor_gasto_centavos),
            licitacoesAbertas: bigintToSafeNumber(row.licitacoes_abertas),
            contratosNoPeriodo: bigintToSafeNumber(row.contratos_no_periodo),
        }));
    },
};
