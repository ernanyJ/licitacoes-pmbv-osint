import { getJson } from "./client"

export type GraphLabelCount = { label: string; count: number }
export type GraphRelTypeCount = { type: string; count: number }

export type GraphStats = {
  totalNodes: number
  totalRelationships: number
  nodesByLabel: GraphLabelCount[]
  relationshipsByType: GraphRelTypeCount[]
}

export type GraphInsights = {
  topEmpresasPorGanhos: Array<{
    cnpj: string
    nome: string | null
    ganhos: number
  }>
  topSociosPorEmpresas: Array<{
    socioKey: string
    nome: string | null
    empresasDistintas: number
  }>
  topUnidadesGestoras: Array<{
    ugKey: string
    sigla: string | null
    nome: string | null
    gestoes: number
  }>
  topFiscais: Array<{
    fKey: string
    nome: string | null
    matricula: string | null
    fiscalizacoes: number
  }>
}

export type GraphNode = {
  id: string
  labels: string[]
  title: string
  properties: Record<string, unknown>
}

export type GraphEdge = {
  sourceId: string
  targetId: string
  type: string
}

export type GraphSubgraph = {
  nodes: GraphNode[]
  edges: GraphEdge[]
}

export async function getGraphStats(): Promise<GraphStats> {
  return getJson<GraphStats>("/graph/stats")
}

export async function getGraphInsights(limit = 10): Promise<GraphInsights> {
  const q = new URLSearchParams({ limit: String(limit) })
  return getJson<GraphInsights>(`/graph/insights?${q}`)
}

export type GetSubgraphParams = {
  focus: "empresa" | "licitacao" | "socio"
  id: string
  depth?: number
  limit?: number
}

export async function getGraphSubgraph(
  params: GetSubgraphParams,
): Promise<GraphSubgraph> {
  const q = new URLSearchParams({
    focus: params.focus,
    id: params.id,
  })
  if (params.depth != null) q.set("depth", String(params.depth))
  if (params.limit != null) q.set("limit", String(params.limit))
  return getJson<GraphSubgraph>(`/graph/subgraph?${q}`)
}

export type GraphSocioSearchRow = {
  socioKey: string
  nome: string | null
  documento: string | null
  qualificacao: string | null
  empresasDistintas: number
}

export type GraphSocioSearchResult = {
  items: GraphSocioSearchRow[]
  total: number
}

export async function searchGraphSocios(
  q: string,
  limit = 12,
): Promise<GraphSocioSearchResult> {
  const params = new URLSearchParams({ q: q.trim(), limit: String(limit) })
  return getJson<GraphSocioSearchResult>(`/graph/socios/search?${params}`)
}
