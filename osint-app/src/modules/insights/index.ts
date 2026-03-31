import { Elysia, t, type Static } from "elysia";
import { insightsService } from "./service";
import {
    DashboardAiInsightsResponseModel,
    InsightsErrorModel,
} from "./model";

function parseBypassCache(refresh: unknown): boolean {
    if (refresh === true || refresh === 1) return true;
    if (typeof refresh === "string") {
        const s = refresh.trim().toLowerCase();
        return s === "1" || s === "true" || s === "yes";
    }
    return false;
}

export const insightsController = new Elysia()
    .get(
        "/insights/dashboard-ai",
        async ({ query, set }) => {
            try {
                return await insightsService.generateDashboardInsights({
                    bypassCache: parseBypassCache(query.refresh),
                    from:
                        typeof query.from === "string" ? query.from : undefined,
                    to: typeof query.to === "string" ? query.to : undefined,
                });
            } catch (err) {
                const msg = err instanceof Error ? err.message : String(err);
                if (
                    msg.includes("ISO dates") ||
                    msg.includes("from must be on or before") ||
                    msg.includes("granularity must be") ||
                    msg.includes("unidadeGestoraId must be")
                ) {
                    set.status = 400;
                    return { message: msg } satisfies Static<
                        typeof InsightsErrorModel
                    >;
                }
                if (msg.includes("GEMINI_API_KEY")) {
                    set.status = 503;
                    return { message: msg } satisfies Static<
                        typeof InsightsErrorModel
                    >;
                }
                if (
                    msg.includes("not JSON") ||
                    msg.includes("formato inesperado") ||
                    msg.includes("JSON válido")
                ) {
                    set.status = 502;
                    return { message: msg } satisfies Static<
                        typeof InsightsErrorModel
                    >;
                }
                set.status = 500;
                return { message: msg } satisfies Static<
                    typeof InsightsErrorModel
                >;
            }
        },
        {
            tags: ["Insights"],
            response: {
                200: DashboardAiInsightsResponseModel,
                400: InsightsErrorModel,
                500: InsightsErrorModel,
                502: InsightsErrorModel,
                503: InsightsErrorModel,
            },
            query: t.Object({
                /** Início do período (YYYY-MM-DD). Omitir = default da API (último ano). */
                from: t.Optional(t.String()),
                /** Fim do período (YYYY-MM-DD). */
                to: t.Optional(t.String()),
                /** Passar true, 1 ou true (string) para ignorar cache de 30 min e gerar de novo. */
                refresh: t.Optional(
                    t.Union([t.Boolean(), t.String(), t.Numeric()]),
                ),
            }),
            detail: {
                summary: "Insights de alertas e anomalias (IA)",
                description:
                    "Agrega dados do PostgreSQL no período informado (e Neo4j global se disponível). Cache de 30 min por combinação from+to; use ?refresh=1 para forçar nova geração.",
            },
        },
    );
