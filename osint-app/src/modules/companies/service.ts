import { prisma } from "../../config/prisma";

export const companiesService = {
    findAll: async (page: number = 1, limit: number = 25) => {
        const skip = (page - 1) * limit;
        const [items, total] = await Promise.all([
            prisma.licitacaoEmpresaVencedora.findMany({
                skip,
                take: limit,
                orderBy: { id: "asc" },
            }),
            prisma.licitacaoEmpresaVencedora.count(),
        ]);
        return { items, total, page, limit };
    },

    findById: async (id: number) => {
        return prisma.licitacaoEmpresaVencedora.findUnique({
            where: { id },
            include: { contratos: true },
        });
    },

    findTopByContractCount: async (limit: number) => {
        type RawRow = {
            cnpj: string;
            nome: string | null;
            total_contratos: bigint;
            total_valor_centavos: bigint;
        };

        const rows = await prisma.$queryRaw<RawRow[]>`
            SELECT
                e.cnpj,
                MAX(e.nome) AS nome,
                COUNT(c.id)::bigint AS total_contratos,
                COALESCE(SUM(c.valor_centavos), 0)::bigint AS total_valor_centavos
            FROM licitacao_empresas_vencedoras e
            INNER JOIN licitacao_empresa_contratos c
                ON c.licitacao_empresa_id = e.id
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
    },

    findTopByRevenue: async (limit: number) => {
        type RawRow = {
            cnpj: string;
            nome: string | null;
            total_contratos: bigint;
            total_valor_centavos: bigint;
        };

        const rows = await prisma.$queryRaw<RawRow[]>`
            WITH deduped AS (
                SELECT DISTINCT ON (
                    c.licitacao_empresa_id,
                    c.vigencia_inicio,
                    c.vigencia_fim
                )
                    c.licitacao_empresa_id,
                    c.valor_centavos
                FROM licitacao_empresa_contratos c
                ORDER BY
                    c.licitacao_empresa_id,
                    c.vigencia_inicio,
                    c.vigencia_fim,
                    c.valor_centavos DESC NULLS LAST
            )
            SELECT
                e.cnpj,
                MAX(e.nome) AS nome,
                COUNT(DISTINCT e.id)::bigint AS total_contratos,
                COALESCE(SUM(d.valor_centavos), 0)::bigint AS total_valor_centavos
            FROM licitacao_empresas_vencedoras e
            INNER JOIN deduped d ON d.licitacao_empresa_id = e.id
            GROUP BY e.cnpj
            ORDER BY
                COALESCE(SUM(d.valor_centavos), 0) DESC,
                COUNT(DISTINCT e.id) DESC,
                e.cnpj ASC
            LIMIT ${limit}
        `;

        return rows.map((row) => ({
            cnpj: row.cnpj,
            nome: row.nome ?? "",
            totalContratos: Number(row.total_contratos),
            totalValorCentavos: Number(row.total_valor_centavos),
        }));
    },

    /** Licitações com valor estimado ou licitado > R$ 50M; agrega por nome da empresa vencedora */
    findTopByLicitacaoValor: async (limit: number) => {
        const thresholdCentavos = 5_000_000_000n;

        type RawRow = {
            nome: string | null;
            cnpj: string | null;
            total_valor_licitado_centavos: bigint;
        };

        const rows = await prisma.$queryRaw<RawRow[]>`
            SELECT
                lev.nome,
                MAX(lev.cnpj) AS cnpj,
                COALESCE(SUM(ld.valor_licitado_centavos), 0)::bigint
                    AS total_valor_licitado_centavos
            FROM licitacoes_detalhes ld
            INNER JOIN licitacao_empresas_vencedoras lev
                ON lev.licitacao_id = ld.licitacao_id
            WHERE COALESCE(ld.valor_estimado_centavos, 0) > ${thresholdCentavos}
               OR COALESCE(ld.valor_licitado_centavos, 0) > ${thresholdCentavos}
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
    },
};
