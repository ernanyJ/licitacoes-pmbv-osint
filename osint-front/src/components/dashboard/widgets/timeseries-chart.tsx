import { useMemo } from "react"
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import type { UnidadeGestoraTimeseriesPoint } from "@/lib/api/types"
import { formatBRLFromCentavos } from "@/lib/format"

type TimeseriesChartProps = {
  points: UnidadeGestoraTimeseriesPoint[]
  from: string
  to: string
  granularity: string
}

function aggregateValorGastoByPeriod(
  items: UnidadeGestoraTimeseriesPoint[],
): { period: string; valorGastoCentavos: number }[] {
  const map = new Map<string, number>()
  for (const p of items) {
    map.set(p.period, (map.get(p.period) ?? 0) + p.valorGastoCentavos)
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([period, valorGastoCentavos]) => ({ period, valorGastoCentavos }))
}

export function TimeseriesChart({
  points,
  from,
  to,
  granularity,
}: TimeseriesChartProps) {
  const data = useMemo(
    () => aggregateValorGastoByPeriod(points),
    [points],
  )

  return (
    <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium">Gasto por período (agregado)</h3>
        <p className="font-mono text-xs text-muted-foreground">
          {from} → {to} · {granularity}
        </p>
      </div>
      {data.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sem pontos no intervalo.</p>
      ) : (
        <div className="h-[280px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey="period"
                tick={{ fontSize: 11 }}
                className="text-muted-foreground"
              />
              <YAxis
                tick={{ fontSize: 11 }}
                tickFormatter={(v: number) =>
                  formatBRLFromCentavos(v)
                }
                width={72}
              />
              <Tooltip
                formatter={(value: unknown) => {
                  const n =
                    typeof value === "number" ? value : Number(value)
                  return Number.isFinite(n)
                    ? formatBRLFromCentavos(n)
                    : ""
                }}
                labelFormatter={(label) => `Período: ${label}`}
                contentStyle={{
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
              <Line
                type="monotone"
                dataKey="valorGastoCentavos"
                name="Valor gasto"
                stroke="var(--chart-4)"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
