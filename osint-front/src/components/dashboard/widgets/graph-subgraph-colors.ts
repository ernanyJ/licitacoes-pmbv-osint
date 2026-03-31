/** Tipos de nó Neo4j usados no painel — cor alinhada à legenda */
export const GRAPH_NODE_TYPES = [
  { neoLabel: "Licitacao", title: "Licitação", color: "#6366f1" },
  { neoLabel: "Empresa", title: "Empresa", color: "#22c55e" },
  { neoLabel: "Socio", title: "Sócio", color: "#f97316" },
  { neoLabel: "Contrato", title: "Contrato", color: "#eab308" },
  { neoLabel: "UnidadeGestora", title: "Unidade gestora", color: "#06b6d4" },
  { neoLabel: "Fiscal", title: "Fiscal", color: "#ec4899" },
  { neoLabel: "Item", title: "Item", color: "#a855f7" },
] as const

export const GRAPH_NODE_DEFAULT_COLOR = "#64748b"

export function colorForNodeLabels(labels: string[]): string {
  const k = labels[0] ?? ""
  const row = GRAPH_NODE_TYPES.find((t) => t.neoLabel === k)
  return row?.color ?? GRAPH_NODE_DEFAULT_COLOR
}

/** Paleta cíclica para tipos de relacionamento no subgrafo */
export const LINK_TYPE_COLORS = [
  "#c084fc",
  "#38bdf8",
  "#fbbf24",
  "#4ade80",
  "#fb7185",
  "#a78bfa",
  "#2dd4bf",
  "#f97316",
  "#e879f9",
  "#94a3b8",
] as const

export function linkColorMapForEdgeTypes(types: string[]): Map<string, string> {
  const unique = [...new Set(types.map((t) => t.trim()).filter(Boolean))].sort()
  const m = new Map<string, string>()
  unique.forEach((t, i) => {
    m.set(t, LINK_TYPE_COLORS[i % LINK_TYPE_COLORS.length])
  })
  return m
}
