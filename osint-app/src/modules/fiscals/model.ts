import { t, type Static } from "elysia";
import { paginatedResponseSchema } from "../../common/pagination";

export const FiscalAggregatedResponseModel = t.Object({
    matricula: t.String(),
    nome: t.String(),
    totalLicitacoes: t.Number(),
});

export type FiscalAggregatedResponseModel = Static<
    typeof FiscalAggregatedResponseModel
>;

export const PaginatedFiscalAggregatedResponseModel = paginatedResponseSchema(
    FiscalAggregatedResponseModel,
);

export type PaginatedFiscalAggregatedResponseModel = Static<
    typeof PaginatedFiscalAggregatedResponseModel
>;
