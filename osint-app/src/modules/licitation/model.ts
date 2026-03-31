import { t, type Static } from "elysia";
import { paginatedResponseSchema } from "../../common/pagination";

export const LicitationResponseModel = t.Object({
    id: t.Number(),
    dataAbertura: t.String(),
    objeto: t.String(),
    modalidade: t.String(),
    nProcesso: t.String(),
    valor: t.Number(),
    situacaoLicitacao: t.String(),
});

export type LicitationResponseModel = Static<typeof LicitationResponseModel>;

export const PaginatedLicitationResponseModel = paginatedResponseSchema(
    LicitationResponseModel,
);

export type PaginatedLicitationResponseModel = Static<
    typeof PaginatedLicitationResponseModel
>;

export const LicitationDetailsResponseModel = t.Object({
    licitacaoId: t.Number(),
    dataAbertura: t.String(),
    dataPublicacao: t.String(),
    localPublicado: t.String(),
    localExecucao: t.String(),
    statusEntrega: t.String(),
    situacao: t.String(),
    modalidade: t.String(),
    dataHomologacao: t.String(),
    publicacaoHomologacao: t.String(),
    valorEstimadoCentavos: t.Number(),
    valorLicitadoCentavos: t.Number(),
    valorTotalItensCentavos: t.Number(),
    rawPayload: t.Any(),
    createdAt: t.String(),
    updatedAt: t.String(),
    fetchErro: t.String(),
});


export const LicitationWithDetailsResponseModel = t.Object({
    id: t.Number(),
    dataAbertura: t.String(),
    objeto: t.String(),
    modalidade: t.String(),
    nProcesso: t.String(),
    valor: t.Number(),
    situacaoLicitacao: t.String(),
    detalhes: t.Union([LicitationDetailsResponseModel, t.Null()]),
});

export type LicitationWithDetailsResponseModel = Static<typeof LicitationWithDetailsResponseModel>;


export const LicitationItemsResponseModel = t.Object({
    id: t.Number(),
    licitacaoId: t.Number(),
    objeto: t.String(),
    tipo: t.String(),
    fonteRecurso: t.String(),
    unidade: t.String(),
    qtd: t.String(),
    valorItemCentavos: t.Number(),
    totalCentavos: t.Number(),
});

export type LicitationItemsResponseModel = Static<typeof LicitationItemsResponseModel>;
