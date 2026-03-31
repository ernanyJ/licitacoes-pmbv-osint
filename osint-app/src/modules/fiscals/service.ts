import { prisma } from "../../config/prisma";

export const fiscalsService = {
    findAllAggregated: async (page: number, limit: number) => {
        const skip = (page - 1) * limit;

        type CountRow = { total: bigint };
        type DataRow = {
            matricula: string | null;
            nome: string | null;
            total_licitacoes: bigint;
        };

        const [countRows, dataRows] = await Promise.all([
            prisma.$queryRaw<CountRow[]>`
                SELECT COUNT(*)::bigint AS total
                FROM (
                    SELECT 1
                    FROM licitacao_fiscais
                    WHERE (NULLIF(TRIM(COALESCE(matricula, '')), '') IS NOT NULL)
                       OR (NULLIF(TRIM(COALESCE(nome, '')), '') IS NOT NULL)
                    GROUP BY COALESCE(NULLIF(TRIM(matricula), ''), nome)
                ) sub
            `,
            prisma.$queryRaw<DataRow[]>`
                WITH agg AS (
                    SELECT
                        COALESCE(NULLIF(TRIM(matricula), ''), nome) AS fiscal_key,
                        MAX(NULLIF(TRIM(matricula), '')) AS matricula,
                        MAX(nome) AS nome,
                        COUNT(DISTINCT licitacao_id)::bigint AS total_licitacoes
                    FROM licitacao_fiscais
                    WHERE (NULLIF(TRIM(COALESCE(matricula, '')), '') IS NOT NULL)
                       OR (NULLIF(TRIM(COALESCE(nome, '')), '') IS NOT NULL)
                    GROUP BY COALESCE(NULLIF(TRIM(matricula), ''), nome)
                )
                SELECT matricula, nome, total_licitacoes
                FROM agg
                ORDER BY
                    total_licitacoes DESC,
                    COALESCE(matricula, '') ASC,
                    COALESCE(nome, '') ASC
                LIMIT ${limit} OFFSET ${skip}
            `,
        ]);

        const total = Number(countRows[0]?.total ?? 0n);
        const items = dataRows.map((row) => ({
            matricula: row.matricula ?? "",
            nome: row.nome ?? "",
            totalLicitacoes: Number(row.total_licitacoes),
        }));

        return { items, total, page, limit };
    },
};
