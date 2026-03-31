import { t, type Static } from "elysia";
import { paginatedResponseSchema } from "../../common/pagination";

export const CompanyResponseModel = t.Object({
    id: t.Number(),
    licitacaoId: t.Number(),
    cnpj: t.String(),
    nome: t.String(),
});

export type CompanyResponseModel = Static<typeof CompanyResponseModel>;

export const PaginatedCompanyResponseModel = paginatedResponseSchema(
    CompanyResponseModel,
);

export type PaginatedCompanyResponseModel = Static<
    typeof PaginatedCompanyResponseModel
>;

export const CompanyContractResponseModel = t.Object({
    id: t.Number(),
    licitacaoEmpresaId: t.Number(),
    tipo: t.String(),
    contrato: t.String(),
    assinatura: t.String(),
    valorCentavos: t.Number(),
    vigenciaInicio: t.String(),
    vigenciaFim: t.String(),
});

export type CompanyContractResponseModel = Static<
    typeof CompanyContractResponseModel
>;

export const CompanyDetailResponseModel = t.Object({
    id: t.Number(),
    licitacaoId: t.Number(),
    cnpj: t.String(),
    nome: t.String(),
    contratos: t.Array(CompanyContractResponseModel),
});

export type CompanyDetailResponseModel = Static<typeof CompanyDetailResponseModel>;

export const CompanyTopByContractsItemModel = t.Object({
    cnpj: t.String(),
    nome: t.String(),
    totalContratos: t.Number(),
    totalValorCentavos: t.Number(),
});

export type CompanyTopByContractsItemModel = Static<
    typeof CompanyTopByContractsItemModel
>;

export const CompanyTopByContractsResponseModel = t.Object({
    items: t.Array(CompanyTopByContractsItemModel),
});

export type CompanyTopByContractsResponseModel = Static<
    typeof CompanyTopByContractsResponseModel
>;

/** Soma de valor licitado (licitacoes_detalhes), não contratos */
export const CompanyTopByLicitacaoValorItemModel = t.Object({
    nome: t.String(),
    cnpj: t.String(),
    totalValorLicitadoCentavos: t.Number(),
});

export type CompanyTopByLicitacaoValorItemModel = Static<
    typeof CompanyTopByLicitacaoValorItemModel
>;

export const CompanyTopByLicitacaoValorResponseModel = t.Object({
    items: t.Array(CompanyTopByLicitacaoValorItemModel),
});

export type CompanyTopByLicitacaoValorResponseModel = Static<
    typeof CompanyTopByLicitacaoValorResponseModel
>;
