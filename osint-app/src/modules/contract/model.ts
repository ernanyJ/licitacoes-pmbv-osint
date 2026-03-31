import { t, type Static } from "elysia";

export const ContractByCnpjResponseModel = t.Object({
    id: t.Number(),
    licitacaoEmpresaId: t.Number(),
    licitacaoId: t.Number(),
    cnpj: t.String(),
    nomeEmpresa: t.String(),
    tipo: t.String(),
    contrato: t.String(),
    assinatura: t.String(),
    valorCentavos: t.Number(),
    vigenciaInicio: t.String(),
    vigenciaFim: t.String(),
});

export type ContractByCnpjResponseModel = Static<
    typeof ContractByCnpjResponseModel
>;

export const ContractsByCnpjResponseModel = t.Object({
    items: t.Array(ContractByCnpjResponseModel),
});

export type ContractsByCnpjResponseModel = Static<
    typeof ContractsByCnpjResponseModel
>;
