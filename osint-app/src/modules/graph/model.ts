import { t, type Static } from "elysia";

export const GraphLabelCountModel = t.Object({
    label: t.String(),
    count: t.Number(),
});

export const GraphRelTypeCountModel = t.Object({
    type: t.String(),
    count: t.Number(),
});

export const GraphStatsResponseModel = t.Object({
    totalNodes: t.Number(),
    totalRelationships: t.Number(),
    nodesByLabel: t.Array(GraphLabelCountModel),
    relationshipsByType: t.Array(GraphRelTypeCountModel),
});

export type GraphStatsResponseModel = Static<typeof GraphStatsResponseModel>;

export const InsightEmpresaModel = t.Object({
    cnpj: t.String(),
    nome: t.Union([t.String(), t.Null()]),
    ganhos: t.Number(),
});

export const InsightSocioModel = t.Object({
    socioKey: t.String(),
    nome: t.Union([t.String(), t.Null()]),
    empresasDistintas: t.Number(),
});

export const InsightUgModel = t.Object({
    ugKey: t.String(),
    sigla: t.Union([t.String(), t.Null()]),
    nome: t.Union([t.String(), t.Null()]),
    gestoes: t.Number(),
});

export const InsightFiscalModel = t.Object({
    fKey: t.String(),
    nome: t.Union([t.String(), t.Null()]),
    matricula: t.Union([t.String(), t.Null()]),
    fiscalizacoes: t.Number(),
});

export const GraphInsightsResponseModel = t.Object({
    topEmpresasPorGanhos: t.Array(InsightEmpresaModel),
    topSociosPorEmpresas: t.Array(InsightSocioModel),
    topUnidadesGestoras: t.Array(InsightUgModel),
    topFiscais: t.Array(InsightFiscalModel),
});

export type GraphInsightsResponseModel = Static<typeof GraphInsightsResponseModel>;

export const GraphNodeResponseModel = t.Object({
    id: t.String(),
    labels: t.Array(t.String()),
    title: t.String(),
    properties: t.Record(t.String(), t.Any()),
});

export const GraphEdgeResponseModel = t.Object({
    sourceId: t.String(),
    targetId: t.String(),
    type: t.String(),
});

export const GraphSubgraphResponseModel = t.Object({
    nodes: t.Array(GraphNodeResponseModel),
    edges: t.Array(GraphEdgeResponseModel),
});

export type GraphSubgraphResponseModel = Static<typeof GraphSubgraphResponseModel>;

export const GraphErrorResponseModel = t.Object({
    message: t.String(),
});

export const GraphSocioSearchRowModel = t.Object({
    socioKey: t.String(),
    nome: t.Union([t.String(), t.Null()]),
    documento: t.Union([t.String(), t.Null()]),
    qualificacao: t.Union([t.String(), t.Null()]),
    empresasDistintas: t.Number(),
});

export const GraphSocioSearchResponseModel = t.Object({
    items: t.Array(GraphSocioSearchRowModel),
    total: t.Number(),
});

export type GraphSocioSearchResponse = Static<typeof GraphSocioSearchResponseModel>;
