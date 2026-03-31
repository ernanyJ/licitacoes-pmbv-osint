import { normalizeCnpjDigits } from "../../common/cnpj";
import { prisma } from "../../config/prisma";

const MAX_OBJETO_SEARCH_LEN = 200;

/** Remove caracteres que atuam como curinga em LIKE (PostgreSQL) para evitar buscas abusivas. */
function sanitizeObjetoSearch(raw: string): string {
    return raw
        .trim()
        .slice(0, MAX_OBJETO_SEARCH_LEN)
        .replace(/[%_\\]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

export const licitationService = {
    findAll: async (page: number = 1, limit: number = 25) => {
        const skip = (page - 1) * limit;
        const [items, total] = await Promise.all([
            prisma.licitacao.findMany({
                skip,
                take: limit,
            }),
            prisma.licitacao.count(),
        ]);
        return { items, total, page, limit };
    },
    /** Busca parcial no campo `objeto` da licitação (case-insensitive). */
    searchByObjeto: async (
        q: string,
        page: number = 1,
        limit: number = 25,
    ) => {
        const term = sanitizeObjetoSearch(q);
        if (term.length === 0) {
            return { items: [], total: 0 };
        }
        const skip = (page - 1) * limit;
        const where = {
            objeto: { contains: term, mode: "insensitive" as const },
        };
        const [items, total] = await Promise.all([
            prisma.licitacao.findMany({
                where,
                skip,
                take: limit,
                orderBy: { id: "desc" },
            }),
            prisma.licitacao.count({ where }),
        ]);
        return { items, total };
    },
    findByWinnerCnpj: async (
        cnpj: string,
        page: number = 1,
        limit: number = 25,
    ) => {
        const digits = normalizeCnpjDigits(cnpj);
        if (digits.length === 0) {
            return { items: [], total: 0 };
        }
        const skip = (page - 1) * limit;
        const [rows, total] = await Promise.all([
            prisma.licitacaoEmpresaVencedora.findMany({
                where: { cnpj: digits },
                include: { licitacao: true },
                orderBy: { licitacaoId: "asc" },
                skip,
                take: limit,
            }),
            prisma.licitacaoEmpresaVencedora.count({
                where: { cnpj: digits },
            }),
        ]);
        return {
            items: rows.map((row) => row.licitacao),
            total,
        };
    },
    findById: async (id: number) => {
        return await prisma.licitacao.findUnique({
            where: { id }
        });
    },
    getDetails: async (id: number) => {
        const licitation = await prisma.licitacao.findUnique({
            where: { id },
            include: {
                detalhes: true,
            },
        });
        return licitation;
    },
    getItems: async (id: number) => {
        const lic = await prisma.licitacao.findUnique({ where: { id } });
        if (!lic) return null;
        return prisma.licitacaoItem.findMany({
            where: { licitacaoId: id },
        });
    },
}