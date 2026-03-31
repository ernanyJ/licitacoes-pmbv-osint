import { useCallback, useEffect, useMemo, useState } from "react"

import { ApiError, getTimeseries } from "@/lib/api"
import { aggregateTimeseriesBySigla } from "@/lib/aggregate-unidade-gestora"
import {
  formatBRLCompactFromCentavos,
  formatIsoDate,
} from "@/lib/format"

import { DashboardSection } from "../layout/dashboard-section"
import { StatCard } from "../widgets/stat-card"
import { SecretariasDateRange } from "../widgets/secretarias-date-range"
import { SecretariasSpendingChart } from "../widgets/secretarias-spending-chart"

function defaultFromTo(): { from: string; to: string } {
  const to = new Date()
  const from = new Date(to)
  from.setFullYear(from.getFullYear() - 1)
  const pad = (n: number) => String(n).padStart(2, "0")
  const toStr = `${to.getFullYear()}-${pad(to.getMonth() + 1)}-${pad(to.getDate())}`
  const fromStr = `${from.getFullYear()}-${pad(from.getMonth() + 1)}-${pad(from.getDate())}`
  return { from: fromStr, to: toStr }
}

export function SecretariasSection() {
  const initialRange = defaultFromTo()
  const [from, setFrom] = useState(initialRange.from)
  const [to, setTo] = useState(initialRange.to)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<Awaited<
    ReturnType<typeof getTimeseries>
  > | null>(null)

  const rangeCommit = useCallback((f: string, t: string) => {
    setFrom(f)
    setTo(t)
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    ;(async () => {
      try {
        const res = await getTimeseries({
          from,
          to,
          granularity: "month",
        })
        if (cancelled) return
        setData(res)
      } catch (e) {
        if (cancelled) return
        setError(
          e instanceof ApiError ? e.message : "Falha ao carregar gastos por UG.",
        )
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [from, to])

  const aggregated = useMemo(
    () => (data ? aggregateTimeseriesBySigla(data.items) : []),
    [data],
  )

  const totals = useMemo(() => {
    let gasto = 0
    let contratos = 0
    let licitacoes = 0
    for (const r of aggregated) {
      gasto += r.valorGastoCentavos
      contratos += r.contratosNoPeriodo
      licitacoes += r.licitacoesAbertas
    }
    const top = aggregated[0]
    return {
      gastoTotalCentavos: gasto,
      contratos,
      licitacoes,
      maiorGastadorSigla: top?.sigla ?? "—",
    }
  }, [aggregated])

  return (
    <DashboardSection
      accent="emerald"
      header={
        <div className="space-y-1">
          <h2 className="text-lg font-semibold tracking-tight">
            Secretarias — gasto por período
          </h2>
          <p className="text-sm text-muted-foreground">
            Valores agregados por sigla (várias UGs com a mesma sigla somadas).
            Período:{" "}
            <span className="font-mono text-emerald-700 dark:text-emerald-300">
              {formatIsoDate(from)} — {formatIsoDate(to)}
            </span>
            {data ? (
              <span className="text-muted-foreground">
                {" "}
                · granularidade {data.granularity}
              </span>
            ) : null}
          </p>
        </div>
      }
    >
      <SecretariasDateRange from={from} to={to} onChange={rangeCommit} />

      {loading ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              tone="money"
              label="Gasto total"
              value={formatBRLCompactFromCentavos(totals.gastoTotalCentavos)}
              hint="Soma do valor gasto no período (série mensal)"
            />
            <StatCard
              tone="contracts"
              label="Contratos"
              value={String(totals.contratos)}
              hint="Soma de contratos no período (por sigla agregada)"
            />
            <StatCard
              tone="process"
              label="Licitações abertas"
              value={String(totals.licitacoes)}
              hint="Soma de licitações abertas no período"
            />
            <StatCard
              tone="leader"
              label="Maior gastador"
              value={totals.maiorGastadorSigla}
              hint="Sigla com maior valor agregado"
            />
          </div>
          <SecretariasSpendingChart rows={aggregated} />
        </>
      )}
    </DashboardSection>
  )
}
