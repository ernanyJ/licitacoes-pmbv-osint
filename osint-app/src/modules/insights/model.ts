import { t, type Static } from "elysia";

export const InsightItemKindModel = t.Union([
    t.Literal("alert"),
    t.Literal("anomaly"),
    t.Literal("observation"),
]);

export const InsightSeverityModel = t.Union([
    t.Literal("high"),
    t.Literal("medium"),
    t.Literal("low"),
]);

export const DashboardAiInsightItemModel = t.Object({
    kind: InsightItemKindModel,
    severity: InsightSeverityModel,
    title: t.String(),
    description: t.String(),
});

export type DashboardAiInsightItemModel = Static<
    typeof DashboardAiInsightItemModel
>;

export const DashboardAiInsightsResponseModel = t.Object({
    summary: t.String(),
    items: t.Array(DashboardAiInsightItemModel),
    generatedAt: t.String(),
    model: t.Optional(t.String()),
    periodo: t.Object({
        from: t.String(),
        to: t.String(),
    }),
    /** true quando a resposta veio do cache de 30 min (mesmo período + sem refresh). */
    cached: t.Boolean(),
});

export type DashboardAiInsightsResponseModel = Static<
    typeof DashboardAiInsightsResponseModel
>;

export const InsightsErrorModel = t.Object({
    message: t.String(),
});
