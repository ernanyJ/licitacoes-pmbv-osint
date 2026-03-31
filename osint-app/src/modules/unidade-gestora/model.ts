import { t, type Static } from "elysia";

export const TimeseriesGranularityModel = t.Union([
    t.Literal("day"),
    t.Literal("month"),
    t.Literal("year"),
]);

export type TimeseriesGranularityModel = Static<typeof TimeseriesGranularityModel>;

export const UnidadeGestoraTimeseriesPointModel = t.Object({
    period: t.String(),
    unidadeGestoraId: t.Number(),
    sigla: t.String(),
    nome: t.String(),
    valorGastoCentavos: t.Number(),
    licitacoesAbertas: t.Number(),
    contratosNoPeriodo: t.Number(),
});

export type UnidadeGestoraTimeseriesPointModel = Static<
    typeof UnidadeGestoraTimeseriesPointModel
>;

export const UnidadeGestoraTimeseriesResponseModel = t.Object({
    granularity: TimeseriesGranularityModel,
    from: t.String(),
    to: t.String(),
    items: t.Array(UnidadeGestoraTimeseriesPointModel),
});

export type UnidadeGestoraTimeseriesResponseModel = Static<
    typeof UnidadeGestoraTimeseriesResponseModel
>;
