import { useEffect, useState } from "react"

import { ApiError, getTimeseries } from "@/lib/api"

import { DashboardSection } from "../layout/dashboard-section"
import { TimeseriesChart } from "../widgets/timeseries-chart"

export function TimeseriesSection() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<Awaited<
    ReturnType<typeof getTimeseries>
  > | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    ;(async () => {
      try {
        const res = await getTimeseries()
        if (cancelled) return
        setData(res)
      } catch (e) {
        if (cancelled) return
        setError(
          e instanceof ApiError ? e.message : "Falha ao carregar série temporal.",
        )
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <DashboardSection
      accent="sky"
      title="Unidade gestora — série temporal"
      description="Evolução agregada no intervalo padrão da API (compare com o recorte manual das secretarias)."
    >
      {loading ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : data ? (
        <TimeseriesChart
          points={data.items}
          from={data.from}
          to={data.to}
          granularity={data.granularity}
        />
      ) : null}
    </DashboardSection>
  )
}
