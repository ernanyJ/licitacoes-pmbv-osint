import { AlertTriangle, Info, RefreshCw, Sparkles } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"

import { ApiError, getDashboardAiInsights } from "@/lib/api"
import type {
  DashboardAiInsightKind,
  DashboardAiInsightSeverity,
} from "@/lib/api/types"
import { cn } from "@/lib/utils"

import { SecretariasDateRange } from "./secretarias-date-range"

function defaultFromTo(): { from: string; to: string } {
  const to = new Date()
  const from = new Date(to)
  from.setFullYear(from.getFullYear() - 1)
  const pad = (n: number) => String(n).padStart(2, "0")
  const toStr = `${to.getFullYear()}-${pad(to.getMonth() + 1)}-${pad(to.getDate())}`
  const fromStr = `${from.getFullYear()}-${pad(from.getMonth() + 1)}-${pad(from.getDate())}`
  return { from: fromStr, to: toStr }
}

function kindIcon(kind: DashboardAiInsightKind) {
  switch (kind) {
    case "alert":
      return AlertTriangle
    case "anomaly":
      return Sparkles
    default:
      return Info
  }
}

function severityStyles(severity: DashboardAiInsightSeverity): string {
  switch (severity) {
    case "high":
      return "border-rose-500/35 bg-rose-500/10 text-rose-950 dark:text-rose-100"
    case "medium":
      return "border-amber-500/35 bg-amber-500/10 text-amber-950 dark:text-amber-100"
    default:
      return "border-border/80 bg-muted/40 text-foreground"
  }
}

function kindLabel(kind: DashboardAiInsightKind): string {
  switch (kind) {
    case "alert":
      return "Alerta"
    case "anomaly":
      return "Anomalia"
    default:
      return "Observação"
  }
}

export function AiInsightsPanel() {
  const initial = defaultFromTo()
  const [from, setFrom] = useState(initial.from)
  const [to, setTo] = useState(initial.to)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<Awaited<
    ReturnType<typeof getDashboardAiInsights>
  > | null>(null)

  const rangeCommit = useCallback((f: string, t: string) => {
    setFrom(f)
    setTo(t)
  }, [])

  const load = useCallback(
    async (refresh: boolean) => {
      setLoading(true)
      setError(null)
      try {
        const res = await getDashboardAiInsights({
          refresh,
          from,
          to,
        })
        setData(res)
      } catch (e) {
        setData(null)
        setError(
          e instanceof ApiError
            ? e.message
            : "Não foi possível carregar os insights de IA.",
        )
      } finally {
        setLoading(false)
      }
    },
    [from, to],
  )

  const initRef = useRef(false)
  useEffect(() => {
    if (initRef.current) return
    initRef.current = true
    void load(false)
  }, [load])

  return (
    <section
      className="rounded-2xl border border-violet-500/25 bg-gradient-to-br from-violet-500/[0.07] via-background/90 to-sky-500/[0.05] p-5 shadow-sm ring-1 ring-violet-500/10"
      aria-labelledby="ai-insights-heading"
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2
              id="ai-insights-heading"
              className="text-sm font-semibold tracking-tight text-foreground"
            >
              Insights (IA)
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Alertas e anomalias com base nos dados agregados no período abaixo (PostgreSQL) e no
              grafo Neo4j quando disponível (métricas globais do grafo). Não substitui auditoria
              formal.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {data?.cached ? (
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[0.65rem] text-emerald-800 dark:text-emerald-200">
                Em cache (30 min)
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => void load(true)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border/80 bg-background/80 px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-muted disabled:opacity-50"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", loading && "animate-spin")}
                aria-hidden
              />
              Atualizar
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="min-w-0 flex-1">
            <p className="mb-1.5 text-[0.65rem] font-mono uppercase tracking-widest text-muted-foreground">
              Período da análise
            </p>
            <SecretariasDateRange from={from} to={to} onChange={rangeCommit} />
          </div>
          <button
            type="button"
            onClick={() => void load(false)}
            disabled={loading}
            className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            Analisar período
          </button>
        </div>
      </div>

      {loading ? (
        <p className="mt-4 text-sm text-muted-foreground">Gerando análise…</p>
      ) : error ? (
        <p className="mt-4 text-sm text-destructive">{error}</p>
      ) : data ? (
        <div className="mt-4 space-y-4">
          <p className="text-sm leading-relaxed text-foreground/95">{data.summary}</p>
          <ul className="space-y-2">
            {data.items.map((item, i) => {
              const Icon = kindIcon(item.kind)
              return (
                <li
                  key={`${item.title}-${i}`}
                  className={cn(
                    "flex gap-3 rounded-xl border p-3 text-sm",
                    severityStyles(item.severity),
                  )}
                >
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 opacity-90" aria-hidden />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-medium leading-snug">{item.title}</span>
                      <span className="font-mono text-[0.65rem] uppercase tracking-wide opacity-80">
                        {kindLabel(item.kind)} · {item.severity}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed opacity-95">{item.description}</p>
                  </div>
                </li>
              )
            })}
          </ul>
          <p className="font-mono text-[0.65rem] text-muted-foreground">
            Período: {data.periodo.from} — {data.periodo.to}
            {" · "}
            Gerado em {new Date(data.generatedAt).toLocaleString("pt-BR")}
            {data.model ? ` · ${data.model}` : ""}
          </p>
        </div>
      ) : null}
    </section>
  )
}
