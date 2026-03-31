import { useMemo } from "react"

import {
  GRAPH_NODE_DEFAULT_COLOR,
  GRAPH_NODE_TYPES,
} from "./graph-subgraph-colors"

type LegendNode = { labels?: string[] }

type LegendLink = { type: string }

type GraphSubgraphLegendProps = {
  nodes: LegendNode[]
  links: LegendLink[]
  /** Mesmas cores usadas nas arestas do ForceGraph */
  linkColorMap: Map<string, string>
}

export function GraphSubgraphLegend({
  nodes,
  links,
  linkColorMap,
}: GraphSubgraphLegendProps) {
  const nodeLegendItems = useMemo(() => {
    const seen = new Set<string>()
    const items: { key: string; title: string; color: string }[] = []
    for (const n of nodes) {
      const raw = n.labels?.[0]?.trim()
      if (!raw || seen.has(raw)) continue
      seen.add(raw)
      const known = GRAPH_NODE_TYPES.find((t) => t.neoLabel === raw)
      items.push({
        key: raw,
        title: known?.title ?? raw,
        color: known?.color ?? GRAPH_NODE_DEFAULT_COLOR,
      })
    }
    return items.sort((a, b) => a.title.localeCompare(b.title, "pt-BR"))
  }, [nodes])

  const linkLegendItems = useMemo(() => {
    const seen = new Set<string>()
    const items: { type: string; color: string }[] = []
    for (const l of links) {
      const t = l.type?.trim()
      if (!t || seen.has(t)) continue
      seen.add(t)
      items.push({
        type: t,
        color: linkColorMap.get(t) ?? "#94a3b8",
      })
    }
    return items.sort((a, b) => a.type.localeCompare(b.type, "pt-BR"))
  }, [links, linkColorMap])

  if (nodeLegendItems.length === 0 && linkLegendItems.length === 0) return null

  return (
    <div className="mt-4 space-y-4 border-t border-border/70 pt-3">
      {nodeLegendItems.length > 0 ? (
        <div>
          <p className="mb-2 text-xs font-medium text-muted-foreground">Nós</p>
          <ul
            className="flex flex-wrap gap-x-4 gap-y-2"
            aria-label="Legenda dos tipos de nó"
          >
            {nodeLegendItems.map((row) => (
              <li
                key={row.key}
                className="flex items-center gap-2 text-[0.65rem] text-muted-foreground"
              >
                <span
                  className="size-2.5 shrink-0 rounded-full ring-1 ring-foreground/15"
                  style={{ backgroundColor: row.color }}
                  aria-hidden
                />
                <span className="text-foreground">{row.title}</span>
                <span className="font-mono text-[0.6rem] opacity-80">
                  ({row.key})
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {linkLegendItems.length > 0 ? (
        <div>
          <p className="mb-2 text-xs font-medium text-muted-foreground">
            Ligações
          </p>
          <ul
            className="flex flex-wrap gap-x-4 gap-y-2"
            aria-label="Legenda dos tipos de relacionamento"
          >
            {linkLegendItems.map((row) => (
              <li
                key={row.type}
                className="flex items-center gap-2 text-[0.65rem] text-muted-foreground"
              >
                <span
                  className="h-0.5 w-6 shrink-0 rounded-full ring-1 ring-foreground/10"
                  style={{ backgroundColor: row.color }}
                  aria-hidden
                />
                <span className="font-mono text-[0.65rem] text-foreground">
                  {row.type}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
