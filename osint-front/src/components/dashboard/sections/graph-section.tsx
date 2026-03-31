import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"

import { Check, Copy } from "lucide-react"
import ForceGraph2D from "react-force-graph-2d"

import {
  ApiError,
  getGraphInsights,
  getGraphStats,
  getGraphSubgraph,
  type GraphSubgraph,
} from "@/lib/api"
import { cn } from "@/lib/utils"

import { DashboardSection } from "../layout/dashboard-section"
import {
  colorForNodeLabels,
  linkColorMapForEdgeTypes,
} from "../widgets/graph-subgraph-colors"
import { GraphSubgraphLegend } from "../widgets/graph-subgraph-legend"
import { SocioGraphSearchBar } from "../widgets/socio-graph-search-bar"
import { StatCard } from "../widgets/stat-card"

const SUBGRAPH_HEIGHT = 420
const SUBGRAPH_NODE_REL_SIZE = 5

function subgraphNodeRadius(node: { val?: number }) {
  return Math.sqrt(Math.max(0, Number(node.val) || 1)) * SUBGRAPH_NODE_REL_SIZE
}

function truncateSubgraphLabel(text: string, maxLen: number) {
  const t = text.trim()
  if (t.length <= maxLen) return t
  return `${t.slice(0, Math.max(0, maxLen - 1))}…`
}

/**
 * Tamanho de fonte em coordenadas do grafo para ~`pxOnScreen` pixels na tela após o zoom
 * (`globalScale` vem do react-force-graph).
 */
function subgraphFontGraphUnits(pxOnScreen: number, globalScale: number) {
  return pxOnScreen / globalScale
}

function useHtmlHasDarkClass(): boolean {
  return useSyncExternalStore(
    (onStoreChange) => {
      const root = document.documentElement
      const obs = new MutationObserver(onStoreChange)
      obs.observe(root, { attributes: true, attributeFilter: ["class"] })
      return () => obs.disconnect()
    },
    () => document.documentElement.classList.contains("dark"),
    () => false,
  )
}

function subgraphToForceData(data: GraphSubgraph) {
  const nodes = data.nodes.map((n) => ({
    id: n.id,
    title: n.title,
    labels: n.labels,
  }))
  const links = data.edges.map((e) => ({
    source: e.sourceId,
    target: e.targetId,
    type: e.type,
  }))
  return { nodes, links }
}

export function GraphSection() {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [dims, setDims] = useState({ width: 0, height: SUBGRAPH_HEIGHT })
  const isDark = useHtmlHasDarkClass()

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [stats, setStats] = useState<Awaited<ReturnType<typeof getGraphStats>> | null>(
    null,
  )
  const [insights, setInsights] = useState<
    Awaited<ReturnType<typeof getGraphInsights>> | null
  >(null)

  const [focus, setFocus] = useState<"licitacao" | "empresa" | "socio">(
    "licitacao",
  )
  const [focusId, setFocusId] = useState("")
  const [depth, setDepth] = useState(1)
  const [subgraphLoading, setSubgraphLoading] = useState(false)
  const [subgraphError, setSubgraphError] = useState<string | null>(null)
  const [subgraph, setSubgraph] = useState<GraphSubgraph | null>(null)

  const linkStyles = useMemo(
    () =>
      isDark
        ? {
            line: "rgba(203, 213, 225, 0.5)",
            arrow: "rgba(241, 245, 249, 0.92)",
          }
        : {
            line: "rgba(71, 85, 105, 0.5)",
            arrow: "rgba(51, 65, 85, 0.88)",
          },
    [isDark],
  )

  const measureSubgraph = useCallback(() => {
    const el = wrapRef.current
    if (!el) return
    const w = Math.round(el.getBoundingClientRect().width)
    if (w > 0) setDims({ width: w, height: SUBGRAPH_HEIGHT })
  }, [])

  useLayoutEffect(() => {
    measureSubgraph()
  }, [measureSubgraph, subgraph])

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      requestAnimationFrame(measureSubgraph)
    })
    ro.observe(el)
    window.addEventListener("resize", measureSubgraph)
    return () => {
      ro.disconnect()
      window.removeEventListener("resize", measureSubgraph)
    }
  }, [measureSubgraph, loading])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    ;(async () => {
      try {
        const [s, ins] = await Promise.all([getGraphStats(), getGraphInsights(8)])
        if (cancelled) return
        setStats(s)
        setInsights(ins)
      } catch (e) {
        if (cancelled) return
        setError(
          e instanceof ApiError ? e.message : "Falha ao carregar dados do grafo.",
        )
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const graphData = useMemo(
    () => (subgraph ? subgraphToForceData(subgraph) : { nodes: [], links: [] }),
    [subgraph],
  )

  const linkColorMap = useMemo(() => {
    const types = graphData.links.map((l) => String((l as { type: string }).type ?? ""))
    return linkColorMapForEdgeTypes(types)
  }, [graphData.links])

  const linkPaintColor = useCallback(
    (link: unknown) => {
      const t = String((link as { type?: string }).type ?? "").trim()
      return linkColorMap.get(t) ?? linkStyles.line
    },
    [linkColorMap, linkStyles.line],
  )

  const paintSubgraphNodeLabel = useCallback(
    (node: object, ctx: CanvasRenderingContext2D, globalScale: number) => {
      const n = node as { x?: number; y?: number; title?: string; id?: string; val?: number }
      const x = n.x ?? 0
      const y = n.y ?? 0
      const raw = String(n.title ?? n.id ?? "").trim()
      if (!raw) return

      const r = subgraphNodeRadius(n)
      // Tamanho ~constante em pixels na tela (ver exemplo text-nodes em force-graph).
      // Nunca limite com um número fixo em coords do grafo (ex. 11): com zoom afastado o texto
      // vira subpixel e some.
      const fontAbove = subgraphFontGraphUnits(11, globalScale)
      const pad = 4 / globalScale
      const labelAbove = truncateSubgraphLabel(raw, 42)
      /* Dentro do círculo: texto curto; limitado por r para não “estourar” o nó no zoom */
      const labelIn = truncateSubgraphLabel(raw, 12)
      const fontIn = Math.min(subgraphFontGraphUnits(9, globalScale), r * 1.1)

      ctx.save()
      ctx.textAlign = "center"
      ctx.lineJoin = "round"

      const stroke = isDark ? "rgba(15, 23, 42, 0.92)" : "rgba(255, 255, 255, 0.92)"
      const fill = isDark ? "rgba(226, 232, 240, 0.98)" : "rgba(15, 23, 42, 0.95)"
      const lineW = 3 / globalScale

      ctx.textBaseline = "bottom"
      ctx.font = `${fontAbove}px system-ui, ui-sans-serif, sans-serif`
      ctx.lineWidth = lineW
      ctx.strokeStyle = stroke
      ctx.strokeText(labelAbove, x, y - r - pad)
      ctx.fillStyle = fill
      ctx.fillText(labelAbove, x, y - r - pad)

      ctx.textBaseline = "middle"
      ctx.font = `${fontIn}px system-ui, ui-sans-serif, sans-serif`
      ctx.lineWidth = lineW
      ctx.strokeStyle = stroke
      ctx.strokeText(labelIn, x, y)
      ctx.fillStyle = fill
      ctx.fillText(labelIn, x, y)

      ctx.restore()
    },
    [isDark],
  )

  const loadSubgraph = useCallback(async (idOverride?: string) => {
    const id = (idOverride ?? focusId).trim()
    if (!id) {
      setSubgraphError(
        "Informe o id da licitação, o CNPJ (14 dígitos) ou busque um sócio pelo nome.",
      )
      return
    }
    setSubgraphError(null)
    setSubgraphLoading(true)
    try {
      const data = await getGraphSubgraph({
        focus,
        id,
        depth,
        limit: 140,
      })
      setSubgraph(data)
    } catch (e) {
      setSubgraph(null)
      setSubgraphError(
        e instanceof ApiError ? e.message : "Não foi possível carregar o subgrafo.",
      )
    } finally {
      setSubgraphLoading(false)
    }
  }, [focus, focusId, depth])

  if (loading) {
    return (
      <DashboardSection accent="fuchsia" title="Grafo Neo4j">
        <p className="text-sm text-muted-foreground">Carregando…</p>
      </DashboardSection>
    )
  }

  if (error) {
    return (
      <DashboardSection
        accent="fuchsia"
        title="Grafo Neo4j"
        description="Métricas e exploração dependem do Neo4j sincronizado."
      >
        <p className="text-sm text-destructive">{error}</p>
        <p className="text-xs text-muted-foreground">
          Confira NEO4J_* no backend, suba o Neo4j e rode{" "}
          <code className="rounded bg-muted px-1 py-0.5 font-mono text-[0.8rem]">
            bun run graph:sync
          </code>{" "}
          no osint-app para popular o grafo.
        </p>
      </DashboardSection>
    )
  }

  return (
    <DashboardSection
      accent="fuchsia"
      title="Grafo Neo4j"
      description="Métricas e rankings derivados do grafo sincronizado (empresas, sócios, UGs, fiscais). Explore um subgrafo em torno de uma licitação ou empresa."
    >
      {stats ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            tone="nodes"
            label="Total de nós"
            value={String(stats.totalNodes)}
            hint="Todos os tipos no Neo4j"
          />
          <StatCard
            tone="edges"
            label="Total de relações"
            value={String(stats.totalRelationships)}
            hint="Arestas direcionadas"
          />
          <StatCard
            tone="labels"
            label="Labels (tipos)"
            value={String(stats.nodesByLabel.length)}
            hint="Categorias de nós"
          />
          <StatCard
            tone="relationTypes"
            label="Tipos de relação"
            value={String(stats.relationshipsByType.length)}
            hint="Classes de aresta"
          />
        </div>
      ) : null}

      {stats && stats.nodesByLabel.length > 0 ? (
        <div className="rounded-xl border border-fuchsia-500/25 bg-gradient-to-br from-fuchsia-500/5 to-transparent p-4 text-sm shadow-sm">
          <p className="mb-2 font-medium text-fuchsia-900 dark:text-fuchsia-100">Nós por label</p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted-foreground">
            {stats.nodesByLabel.map((row) => (
              <li key={row.label}>
                {row.label}: <span className="text-foreground">{row.count}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {insights ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <InsightList
            accent="emerald"
            title="Empresas — mais vitórias (GANHOU)"
            rows={insights.topEmpresasPorGanhos.map((r) => ({
              key: r.cnpj,
              primary: r.nome ?? r.cnpj,
              secondary: r.cnpj,
              value: `${r.ganhos} licitações`,
            }))}
          />
          <InsightList
            accent="violet"
            title="Sócios — mais empresas distintas"
            rows={insights.topSociosPorEmpresas.map((r) => ({
              key: r.socioKey,
              primary: r.nome ?? r.socioKey.slice(0, 24),
              secondary: r.socioKey.length > 40 ? `${r.socioKey.slice(0, 40)}…` : r.socioKey,
              value: `${r.empresasDistintas} empresas`,
              copyText: r.socioKey,
            }))}
          />
          <InsightList
            accent="sky"
            title="Unidades gestoras — mais licitações"
            rows={insights.topUnidadesGestoras.map((r) => ({
              key: r.ugKey,
              primary: r.sigla ?? r.nome ?? r.ugKey,
              secondary: r.ugKey,
              value: `${r.gestoes} gestões`,
            }))}
          />
          <InsightList
            accent="rose"
            title="Fiscais — mais licitações fiscalizadas"
            rows={insights.topFiscais.map((r) => ({
              key: r.fKey,
              primary: r.nome ?? r.matricula ?? r.fKey,
              secondary: r.fKey,
              value: `${r.fiscalizacoes} fiscalizações`,
            }))}
          />
        </div>
      ) : null}

      <div className="space-y-3 rounded-xl border border-fuchsia-500/20 bg-card/80 p-4 shadow-sm ring-1 ring-fuchsia-500/10">
        <p className="text-sm font-medium">Explorar subgrafo</p>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
            <label className="flex flex-col gap-1 text-xs">
              <span className="text-muted-foreground">Foco</span>
              <select
                className="rounded-md border border-border bg-background px-2 py-1.5 font-mono text-sm"
                value={focus}
                onChange={(e) => {
                  setFocusId("")
                  const v = e.target.value
                  if (v === "empresa") setFocus("empresa")
                  else if (v === "socio") setFocus("socio")
                  else setFocus("licitacao")
                }}
              >
                <option value="licitacao">Licitação (id numérico)</option>
                <option value="empresa">Empresa (CNPJ, 14 dígitos)</option>
                <option value="socio">Sócio (busca por nome)</option>
              </select>
            </label>
            {focus !== "socio" ? (
              <label className="flex min-w-[12rem] flex-1 flex-col gap-1 text-xs">
                <span className="text-muted-foreground">Id / CNPJ</span>
                <input
                  type="text"
                  className="rounded-md border border-border bg-background px-2 py-1.5 font-mono text-sm"
                  placeholder={
                    focus === "licitacao" ? "ex: 42" : "apenas números"
                  }
                  value={focusId}
                  onChange={(e) => setFocusId(e.target.value)}
                />
              </label>
            ) : null}
            <label className="flex flex-col gap-1 text-xs">
              <span className="text-muted-foreground">Profundidade</span>
              <select
                className="rounded-md border border-border bg-background px-2 py-1.5 font-mono text-sm"
                value={String(depth)}
                onChange={(e) => setDepth(Number(e.target.value))}
              >
                <option value="1">1</option>
                <option value="2">2</option>
              </select>
            </label>
            <button
              type="button"
              className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
              disabled={subgraphLoading || (focus === "socio" && !focusId.trim())}
              onClick={() => void loadSubgraph()}
            >
              {subgraphLoading ? "Carregando…" : "Carregar subgrafo"}
            </button>
          </div>
          {focus === "socio" ? (
            <div className="w-full min-w-0">
              <p className="mb-1.5 text-xs text-muted-foreground">
                Buscar sócio por nome, documento ou trecho do socioKey — ao escolher um
                resultado, o grafo é carregado automaticamente.
              </p>
              <SocioGraphSearchBar
                activeSocioKey={focus === "socio" ? focusId : undefined}
                onSelect={(row) => {
                  setFocusId(row.socioKey)
                  void loadSubgraph(row.socioKey)
                }}
              />
            </div>
          ) : null}
        </div>
        {subgraphError ? (
          <p className="text-sm text-destructive">{subgraphError}</p>
        ) : null}
        <div
          ref={wrapRef}
          className="relative block min-h-[420px] w-full max-w-full overflow-hidden rounded-md border border-border bg-muted/30"
        >
          {graphData.nodes.length === 0 ? (
            <div className="flex h-[420px] items-center justify-center p-4 text-center text-sm text-muted-foreground">
              Carregue um subgrafo: licitação (id), empresa (CNPJ) ou busque um sócio pelo nome
              — em profundidade 2, o foco sócio também mostra licitações ganhas pelas
              empresas.
            </div>
          ) : dims.width > 0 ? (
            <ForceGraph2D
              key={`${dims.width}x${dims.height}-${isDark ? "d" : "l"}`}
              width={dims.width}
              height={dims.height}
              graphData={graphData}
              backgroundColor="transparent"
              nodeRelSize={SUBGRAPH_NODE_REL_SIZE}
              nodeLabel="title"
              nodeCanvasObjectMode="after"
              nodeCanvasObject={paintSubgraphNodeLabel}
              nodeColor={(n) =>
                colorForNodeLabels((n as { labels?: string[] }).labels ?? [])
              }
              linkLabel="type"
              linkWidth={1.35}
              linkColor={linkPaintColor}
              linkDirectionalArrowLength={5}
              linkDirectionalArrowColor={linkPaintColor}
              linkDirectionalArrowRelPos={1}
              cooldownTicks={120}
            />
          ) : (
            <div className="flex h-[420px] items-center justify-center text-sm text-muted-foreground">
              Medindo área do grafo…
            </div>
          )}
        </div>
        {graphData.nodes.length > 0 ? (
          <GraphSubgraphLegend
            nodes={graphData.nodes}
            links={graphData.links}
            linkColorMap={linkColorMap}
          />
        ) : null}
      </div>
    </DashboardSection>
  )
}

type InsightRow = {
  key: string
  primary: string
  secondary: string
  value: string
  /** Texto completo para copiar (ex.: socioKey); exibe botão ao lado do id */
  copyText?: string
}

const insightAccent: Record<
  "emerald" | "violet" | "sky" | "rose",
  { bar: string; title: string }
> = {
  emerald: {
    bar: "from-emerald-500/80 to-emerald-500/20",
    title: "text-emerald-900 dark:text-emerald-100",
  },
  violet: {
    bar: "from-violet-500/80 to-violet-500/20",
    title: "text-violet-900 dark:text-violet-100",
  },
  sky: {
    bar: "from-sky-500/80 to-sky-500/20",
    title: "text-sky-900 dark:text-sky-100",
  },
  rose: {
    bar: "from-rose-500/80 to-rose-500/20",
    title: "text-rose-900 dark:text-rose-100",
  },
}

function InsightList({
  title,
  rows,
  accent,
}: {
  title: string
  rows: InsightRow[]
  accent: keyof typeof insightAccent
}) {
  const a = insightAccent[accent]
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const copyToClipboard = useCallback(async (text: string, rowKey: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(rowKey)
      window.setTimeout(() => setCopiedKey(null), 2000)
    } catch {
      /* clipboard pode falhar em contextos não seguros */
    }
  }, [])

  return (
    <div className="overflow-hidden rounded-xl border border-border/80 bg-card shadow-sm">
      <div className={cn("h-1 bg-gradient-to-r", a.bar)} aria-hidden />
      <div className="p-4">
        <p className={cn("mb-2 text-sm font-semibold", a.title)}>{title}</p>
        {rows.length === 0 ? (
          <p className="text-xs text-muted-foreground">Sem dados.</p>
        ) : (
          <ul className="max-h-48 space-y-2 overflow-y-auto text-xs">
            {rows.map((r) => (
              <li
                key={r.key}
                className="flex flex-col gap-0.5 border-b border-border/60 pb-2 last:border-0"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-medium leading-snug">{r.primary}</span>
                  <span className="shrink-0 font-mono text-muted-foreground">{r.value}</span>
                </div>
                <div className="flex items-start gap-1">
                  <span className="min-w-0 flex-1 break-all font-mono text-[0.7rem] text-muted-foreground">
                    {r.secondary}
                  </span>
                  {r.copyText ? (
                    <button
                      type="button"
                      title="Copiar socioKey"
                      aria-label={`Copiar socioKey: ${r.copyText.slice(0, 48)}${r.copyText.length > 48 ? "…" : ""}`}
                      className="inline-flex h-7 shrink-0 items-center justify-center rounded-md border border-border/80 bg-background/80 px-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      onClick={() => {
                        if (r.copyText) void copyToClipboard(r.copyText, r.key)
                      }}
                    >
                      {copiedKey === r.key ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden />
                      )}
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
