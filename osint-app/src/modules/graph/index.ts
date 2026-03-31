import { Elysia, t } from "elysia";
import { normalizeCnpjDigits } from "../../common/cnpj";
import { getNeo4jDriver } from "../../config/neo4j";
import { graphQueryService } from "./query";
import {
    GraphErrorResponseModel,
    GraphInsightsResponseModel,
    GraphSocioSearchResponseModel,
    GraphStatsResponseModel,
    GraphSubgraphResponseModel,
} from "./model";

function isNeo4jUnavailable(err: unknown): boolean {
    const msg = err instanceof Error ? err.message : String(err);
    return (
        msg.includes("NEO4J_") ||
        msg.includes("Neo4j") ||
        msg.includes("connection") ||
        msg.includes("ECONNREFUSED") ||
        msg.includes("ServiceUnavailable")
    );
}

export const graphController = new Elysia()
    .get(
        "/graph/stats",
        async ({ set }) => {
            try {
                await getNeo4jDriver().verifyConnectivity();
                return await graphQueryService.getStats();
            } catch (err) {
                set.status = 503;
                return {
                    message: isNeo4jUnavailable(err)
                        ? "Neo4j indisponível ou não configurado (NEO4J_URI, NEO4J_USER, NEO4J_PASSWORD)."
                        : err instanceof Error
                          ? err.message
                          : "Falha ao consultar o grafo.",
                };
            }
        },
        {
            tags: ["Graph"],
            response: {
                200: GraphStatsResponseModel,
                503: GraphErrorResponseModel,
            },
            detail: {
                summary: "Estatísticas do grafo Neo4j",
                description:
                    "Contagens de nós por label, relações por tipo e totais. Requer sincronização prévia (graph:sync) e Neo4j acessível.",
            },
        },
    )
    .get(
        "/graph/insights",
        async ({ query, set }) => {
            const raw =
                query.limit != null && query.limit > 0
                    ? Math.floor(query.limit)
                    : 10;
            const limit = Math.min(100, Math.max(1, raw));
            try {
                await getNeo4jDriver().verifyConnectivity();
                return await graphQueryService.getInsights(limit);
            } catch (err) {
                set.status = 503;
                return {
                    message: isNeo4jUnavailable(err)
                        ? "Neo4j indisponível ou não configurado (NEO4J_URI, NEO4J_USER, NEO4J_PASSWORD)."
                        : err instanceof Error
                          ? err.message
                          : "Falha ao consultar o grafo.",
                };
            }
        },
        {
            tags: ["Graph"],
            response: {
                200: GraphInsightsResponseModel,
                503: GraphErrorResponseModel,
            },
            query: t.Object({
                limit: t.Optional(t.Numeric()),
            }),
            detail: {
                summary: "Insights agregados (top empresas, sócios, UGs, fiscais)",
            },
        },
    )
    .get(
        "/graph/socios/search",
        async ({ query, set }) => {
            const rawQ = String(query.q ?? "").trim();
            const limitRaw =
                query.limit != null && query.limit > 0 ? Math.floor(query.limit) : 12;
            const limit = Math.min(50, Math.max(1, limitRaw));

            if (rawQ.length < 2) {
                return { items: [], total: 0 };
            }

            try {
                await getNeo4jDriver().verifyConnectivity();
                const items = await graphQueryService.searchSocios(rawQ, limit);
                return { items, total: items.length };
            } catch (err) {
                set.status = 503;
                return {
                    message: isNeo4jUnavailable(err)
                        ? "Neo4j indisponível ou não configurado (NEO4J_URI, NEO4J_USER, NEO4J_PASSWORD)."
                        : err instanceof Error
                          ? err.message
                          : "Falha ao consultar o grafo.",
                };
            }
        },
        {
            tags: ["Graph"],
            response: {
                200: GraphSocioSearchResponseModel,
                503: GraphErrorResponseModel,
            },
            query: t.Object({
                q: t.Optional(t.String()),
                limit: t.Optional(t.Numeric()),
            }),
            detail: {
                summary: "Busca dinâmica de sócios (nome, documento ou socioKey)",
                description:
                    "Retorna sócios cujo nome, documento ou socioKey contém o termo (case-insensitive). Mínimo 2 caracteres.",
            },
        },
    )
    .get(
        "/graph/subgraph",
        async ({ query, set }) => {
            const focus: "empresa" | "licitacao" | "socio" =
                query.focus === "empresa"
                    ? "empresa"
                    : query.focus === "socio"
                      ? "socio"
                      : "licitacao";
            const depthRaw =
                query.depth != null && query.depth > 0
                    ? Math.floor(query.depth)
                    : 1;
            const depth = Math.min(2, Math.max(1, depthRaw));
            const limitRaw =
                query.limit != null && query.limit > 0
                    ? Math.floor(query.limit)
                    : 120;
            const limit = Math.min(200, Math.max(20, limitRaw));

            const idTrim = String(query.id ?? "").trim();
            if (!idTrim) {
                set.status = 400;
                return { message: "Parâmetro id é obrigatório." };
            }

            if (focus === "empresa") {
                const cnpj = normalizeCnpjDigits(idTrim);
                if (cnpj.length !== 14) {
                    set.status = 400;
                    return {
                        message: "CNPJ deve ter 14 dígitos (apenas números).",
                    };
                }
            } else if (focus === "licitacao") {
                const licId = Number.parseInt(idTrim, 10);
                if (!Number.isFinite(licId) || licId < 1) {
                    set.status = 400;
                    return {
                        message:
                            "Id da licitação deve ser um número inteiro positivo.",
                    };
                }
            } else {
                if (idTrim.length > 2048) {
                    set.status = 400;
                    return {
                        message: "socioKey excede o tamanho máximo permitido.",
                    };
                }
            }

            try {
                await getNeo4jDriver().verifyConnectivity();
                const data = await graphQueryService.getSubgraph({
                    focus,
                    id: idTrim,
                    depth,
                    limit,
                });
                if (data === null) {
                    set.status = 404;
                    const message =
                        focus === "licitacao"
                            ? "Licitação não encontrada no grafo."
                            : focus === "empresa"
                              ? "Empresa não encontrada no grafo (CNPJ inválido ou inexistente)."
                              : "Sócio não encontrado no grafo (socioKey inexistente).";
                    return { message };
                }
                return data;
            } catch (err) {
                set.status = 503;
                return {
                    message: isNeo4jUnavailable(err)
                        ? "Neo4j indisponível ou não configurado (NEO4J_URI, NEO4J_USER, NEO4J_PASSWORD)."
                        : err instanceof Error
                          ? err.message
                          : "Falha ao consultar o grafo.",
                };
            }
        },
        {
            tags: ["Graph"],
            response: {
                200: GraphSubgraphResponseModel,
                400: GraphErrorResponseModel,
                404: GraphErrorResponseModel,
                503: GraphErrorResponseModel,
            },
            query: t.Object({
                focus: t.Optional(
                    t.Union([
                        t.Literal("empresa"),
                        t.Literal("licitacao"),
                        t.Literal("socio"),
                    ]),
                ),
                id: t.String(),
                depth: t.Optional(t.Numeric()),
                limit: t.Optional(t.Numeric()),
            }),
            detail: {
                summary:
                    "Subgrafo: licitação, empresa (CNPJ) ou sócio (socioKey)",
                description:
                    "Foco socio: nó Socio e empresas ligadas por SOCIO_DE; profundidade 2 inclui licitações ganhas (GANHOU). Profundidade 1–2, limite de nós 20–200.",
            },
        },
    );
