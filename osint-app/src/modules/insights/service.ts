import { SchemaType } from "@google/generative-ai";
import { getGeminiClient } from "../../config/gemini";
import { getNeo4jDriver } from "../../config/neo4j";
import { graphQueryService } from "../graph/query";
import { unidadeGestoraService } from "../unidade-gestora/service";
import type { ResolvedTimeseriesQuery } from "../unidade-gestora/timeseries-query";
import { resolveTimeseriesQuery } from "../unidade-gestora/timeseries-query";
import type { DashboardAiInsightsResponseModel } from "./model";
import {
    cacheKeyForPeriod,
    countDetalhesComErroFetchNoPeriodo,
    countDetalhesNoPeriodo,
    countLicitacoesAbertasNoPeriodo,
    findTopByContractCountInPeriod,
    findTopByLicitacaoValorInPeriod,
    findTopRatioLicitadoSobreEstimadoInPeriod,
} from "./snapshot-queries";

/** Cache em memória por período (from|to): evita chamadas repetidas ao Gemini. */
const DASHBOARD_INSIGHTS_CACHE_TTL_MS = 30 * 60 * 1000;

const dashboardInsightsCache = new Map<
    string,
    { expiresAt: number; payload: DashboardAiInsightsResponseModel }
>();

type TimeseriesRow = Awaited<
    ReturnType<typeof unidadeGestoraService.getTimeseries>
>[number];

type Snapshot = {
    generatedAt: string;
    periodo: { from: string; to: string };
    totais: {
        licitacoesComAberturaNoPeriodo: number;
        licitacoesDetalheNoPeriodo: number;
        detalhesComErroFetchNoPeriodo: number;
    };
    topEmpresasPorContratos: Array<{
        cnpj: string;
        nome: string;
        totalContratos: number;
        totalValorCentavos: number;
    }>;
    topEmpresasPorValorLicitadoGrande: Array<{
        nome: string;
        cnpj: string;
        totalValorLicitadoCentavos: number;
    }>;
    topSiglasPorGasto: Array<{
        sigla: string;
        valorGastoCentavos: number;
        contratosNoPeriodo: number;
        licitacoesAbertas: number;
    }>;
    maioresRazoesLicitadoSobreEstimado: Array<{
        licitacaoId: number;
        ratio: number;
        valorEstimadoCentavos: string;
        valorLicitadoCentavos: string;
    }>;
    grafoNeo4j: {
        totalNodes: number;
        totalRelationships: number;
        topEmpresaGanhos: Array<{ cnpj: string; nome: string | null; ganhos: number }>;
        notaEscopo: string;
    } | null;
};

function groupKeySigla(p: TimeseriesRow): string {
    const s = p.sigla?.trim();
    if (s) return s.toUpperCase();
    return `\0ug:${p.unidadeGestoraId}`;
}

function aggregateTopSiglas(
    items: TimeseriesRow[],
    limit: number,
): Snapshot["topSiglasPorGasto"] {
    const map = new Map<
        string,
        {
            sigla: string;
            valorGastoCentavos: number;
            contratosNoPeriodo: number;
            licitacoesAbertas: number;
        }
    >();
    for (const p of items) {
        const key = groupKeySigla(p);
        const displaySigla = p.sigla?.trim() || "—";
        const cur = map.get(key);
        if (!cur) {
            map.set(key, {
                sigla: displaySigla,
                valorGastoCentavos: p.valorGastoCentavos,
                contratosNoPeriodo: p.contratosNoPeriodo,
                licitacoesAbertas: p.licitacoesAbertas,
            });
        } else {
            cur.valorGastoCentavos += p.valorGastoCentavos;
            cur.contratosNoPeriodo += p.contratosNoPeriodo;
            cur.licitacoesAbertas += p.licitacoesAbertas;
        }
    }
    return [...map.values()]
        .sort((a, b) => b.valorGastoCentavos - a.valorGastoCentavos)
        .slice(0, limit);
}

async function buildSnapshot(period: ResolvedTimeseriesQuery): Promise<Snapshot> {
    const generatedAt = new Date().toISOString();
    const { from, to, granularity } = period;

    const [
        licitacoesNoPeriodo,
        detalhesNoPeriodo,
        detalhesComErro,
        topContratos,
        topValor,
        ratioRows,
        tsRows,
    ] = await Promise.all([
        countLicitacoesAbertasNoPeriodo(from, to),
        countDetalhesNoPeriodo(from, to),
        countDetalhesComErroFetchNoPeriodo(from, to),
        findTopByContractCountInPeriod(from, to, 5),
        findTopByLicitacaoValorInPeriod(from, to, 5),
        findTopRatioLicitadoSobreEstimadoInPeriod(from, to, 5),
        unidadeGestoraService.getTimeseries({
            from,
            to,
            granularity,
        }),
    ]);

    let grafoNeo4j: Snapshot["grafoNeo4j"] = null;
    try {
        await getNeo4jDriver().verifyConnectivity();
        const stats = await graphQueryService.getStats();
        const ins = await graphQueryService.getInsights(5);
        grafoNeo4j = {
            totalNodes: stats.totalNodes,
            totalRelationships: stats.totalRelationships,
            topEmpresaGanhos: ins.topEmpresasPorGanhos.map((r) => ({
                cnpj: r.cnpj,
                nome: r.nome,
                ganhos: r.ganhos,
            })),
            notaEscopo:
                "Visão global do grafo sincronizado (sem filtro pelo período do snapshot).",
        };
    } catch {
        grafoNeo4j = null;
    }

    return {
        generatedAt,
        periodo: { from, to },
        totais: {
            licitacoesComAberturaNoPeriodo: licitacoesNoPeriodo,
            licitacoesDetalheNoPeriodo: detalhesNoPeriodo,
            detalhesComErroFetchNoPeriodo: detalhesComErro,
        },
        topEmpresasPorContratos: topContratos.map((r) => ({
            cnpj: r.cnpj,
            nome: r.nome,
            totalContratos: r.totalContratos,
            totalValorCentavos: r.totalValorCentavos,
        })),
        topEmpresasPorValorLicitadoGrande: topValor.map((r) => ({
            nome: r.nome,
            cnpj: r.cnpj,
            totalValorLicitadoCentavos: r.totalValorLicitadoCentavos,
        })),
        topSiglasPorGasto: aggregateTopSiglas(tsRows, 5),
        maioresRazoesLicitadoSobreEstimado: ratioRows.map((row) => ({
            licitacaoId: row.licitacao_id,
            ratio: row.ratio,
            valorEstimadoCentavos: row.valor_estimado_centavos.toString(),
            valorLicitadoCentavos: row.valor_licitado_centavos.toString(),
        })),
        grafoNeo4j,
    };
}

const insightItemResponseSchema = {
    type: SchemaType.OBJECT,
    properties: {
        kind: {
            type: SchemaType.STRING,
            format: "enum",
            enum: ["alert", "anomaly", "observation"],
            description:
                "alert: risco ou problema; anomaly: padrão incomum nos dados; observation: contexto útil sem alarme",
        },
        severity: {
            type: SchemaType.STRING,
            format: "enum",
            enum: ["high", "medium", "low"],
        },
        title: {
            type: SchemaType.STRING,
            description: "Título curto em português",
        },
        description: {
            type: SchemaType.STRING,
            description:
                "Explicação em 2–4 frases, referenciando apenas fatos do snapshot",
        },
    },
    required: ["kind", "severity", "title", "description"],
} as const;

const insightResponseSchema = {
    type: SchemaType.OBJECT,
    properties: {
        summary: {
            type: SchemaType.STRING,
            description:
                "Parágrafo único: visão geral dos riscos e anomalias mais relevantes",
        },
        items: {
            type: SchemaType.ARRAY,
            items: insightItemResponseSchema,
            description: "Entre 3 e 8 itens",
        },
    },
    required: ["summary", "items"],
} as const;

const SYSTEM_INSTRUCTION = `Você é analista de integridade e transparência em compras públicas (Brasil).
Recebe apenas um JSON de fatos agregados (snapshot) sobre licitações, contratos, valores e, se existir, o grafo Neo4j.
O campo periodo e os totais/reforços de ranking referem-se ao intervalo indicado; o grafo Neo4j pode estar anotado como visão global.
Sua tarefa:
- Identificar possíveis alertas (riscos, concentração, qualidade de dados), anomalias (padrões incomuns) e observações úteis.
- Não invente números nem processos: use só o que está no snapshot. Se faltar dado, diga que é limitação.
- Não acuse ilegalidade: use linguagem de hipótese e de "vale investigar".
- Responda estritamente no formato JSON exigido pelo schema (summary + items).
- Textos em português do Brasil.`;

function modelId(): string {
    return process.env.GEMINI_MODEL?.trim() || "gemini-2.0-flash";
}

function parseJsonFromModelText(text: string): unknown {
    const t = text.trim();
    const fence = t.match(/^```(?:json)?\s*([\s\S]*?)```$/m);
    const body = fence?.[1] != null ? fence[1].trim() : t;
    return JSON.parse(body) as unknown;
}

function isValidInsightPayload(
    v: unknown,
): v is { summary: string; items: DashboardAiInsightsResponseModel["items"] } {
    if (v === null || typeof v !== "object") return false;
    const o = v as Record<string, unknown>;
    if (typeof o.summary !== "string") return false;
    if (!Array.isArray(o.items)) return false;
    for (const it of o.items) {
        if (it === null || typeof it !== "object") return false;
        const x = it as Record<string, unknown>;
        if (
            typeof x.title !== "string" ||
            typeof x.description !== "string" ||
            typeof x.kind !== "string" ||
            typeof x.severity !== "string"
        ) {
            return false;
        }
    }
    return true;
}

async function computeDashboardInsightsFromGemini(
    period: ResolvedTimeseriesQuery,
): Promise<DashboardAiInsightsResponseModel> {
    const snapshot = await buildSnapshot(period);
    const model = getGeminiClient().getGenerativeModel({
        model: modelId(),
        systemInstruction: SYSTEM_INSTRUCTION,
        generationConfig: {
            responseMimeType: "application/json",
            responseSchema: insightResponseSchema,
        },
    });

    const userPrompt = `Analise o seguinte snapshot (JSON) e produza summary + items conforme o schema.

${JSON.stringify(snapshot, null, 2)}`;

    const result = await model.generateContent(userPrompt);
    const text = result.response.text();
    let parsed: unknown;
    try {
        parsed = parseJsonFromModelText(text);
    } catch {
        throw new Error("Resposta do modelo não é JSON válido.");
    }
    if (!isValidInsightPayload(parsed)) {
        throw new Error("JSON do modelo com formato inesperado.");
    }

    return {
        summary: parsed.summary,
        items: parsed.items,
        generatedAt: new Date().toISOString(),
        model: modelId(),
        periodo: { from: period.from, to: period.to },
        cached: false,
    };
}

export type GenerateDashboardInsightsOptions = {
    /** Quando true, ignora o cache e chama o Gemini de novo. */
    bypassCache?: boolean;
    /** Intervalo ISO (YYYY-MM-DD). Omitir = último ano (mesmo default da série temporal). */
    from?: string;
    to?: string;
};

export const insightsService = {
    async generateDashboardInsights(
        options?: GenerateDashboardInsightsOptions,
    ): Promise<DashboardAiInsightsResponseModel> {
        const resolved = resolveTimeseriesQuery({
            from: options?.from,
            to: options?.to,
            granularity: "month",
        });
        if (!resolved.ok) {
            throw new Error(resolved.error);
        }
        const period = resolved.value;
        const key = cacheKeyForPeriod(period);
        const now = Date.now();

        if (!options?.bypassCache) {
            const hit = dashboardInsightsCache.get(key);
            if (hit !== undefined && now < hit.expiresAt) {
                return { ...hit.payload, cached: true };
            }
        }

        const payload = await computeDashboardInsightsFromGemini(period);
        dashboardInsightsCache.set(key, {
            expiresAt: now + DASHBOARD_INSIGHTS_CACHE_TTL_MS,
            payload,
        });
        return payload;
    },
};
