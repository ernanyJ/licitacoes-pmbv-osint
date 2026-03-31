import { normalizeCnpjDigits } from "../../common/cnpj";
import { prisma } from "../../config/prisma";

export const contractService = {
    findAllByCnpj: async (cnpj: string) => {
        const digits = normalizeCnpjDigits(cnpj);
        if (digits.length === 0) {
            return [];
        }

        return prisma.licitacaoEmpresaContrato.findMany({
            where: {
                empresa: {
                    cnpj: digits,
                },
            },
            include: {
                empresa: true,
            },
            orderBy: { id: "asc" },
        });
    },
};
