import { Elysia, t } from "elysia";
import { toIsoStringOrEmpty } from "../../common/date";
import { contractService } from "./service";
import {
    ContractByCnpjResponseModel,
    ContractsByCnpjResponseModel,
} from "./model";

export const contractController = new Elysia().get(
    "/contracts",
    async ({ query }) => {
        const rows = await contractService.findAllByCnpj(query.cnpj ?? "");

        const items: ContractByCnpjResponseModel[] = rows.map((row) => ({
            id: row.id,
            licitacaoEmpresaId: row.licitacaoEmpresaId,
            licitacaoId: row.empresa.licitacaoId,
            cnpj: row.empresa.cnpj,
            nomeEmpresa: row.empresa.nome ?? "",
            tipo: row.tipo ?? "",
            contrato: row.contrato ?? "",
            assinatura: row.assinatura ?? "",
            valorCentavos:
                row.valorCentavos != null ? Number(row.valorCentavos) : 0,
            vigenciaInicio: toIsoStringOrEmpty(row.vigenciaInicio),
            vigenciaFim: toIsoStringOrEmpty(row.vigenciaFim),
        }));

        return { items } satisfies ContractsByCnpjResponseModel;
    },
    {
        tags: ["Contract"],
        response: ContractsByCnpjResponseModel,
        query: t.Object({
            cnpj: t.String(),
        }),
    },
);
