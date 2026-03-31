import { useMemo } from "react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts"

import type { CompanyTopLicitacaoValorItem } from "@/lib/api/types"
import { formatBRLFromCentavos } from "@/lib/format"

import { RechartsTooltipCard } from "./recharts-tooltip-card"

type TopByLicitacaoValorChartProps = {
  items: CompanyTopLicitacaoValorItem[]
}

function shortLabel(nome: string, max = 36) {
  const t = nome.trim()
  if (t.length <= max) return t
  return `${t.slice(0, max - 1)}…`
}

type LicitacaoTooltipRow = {
  rank?: number
  fullNome?: string
  cnpj?: string
  totalValorLicitadoCentavos?: number
}

function LicitacaoValorTooltip({
  active,
  payload,
}: Pick<TooltipContentProps<number, string>, "active" | "payload">) {
  if (!active || !payload?.length) return null
  const row = payload[0]?.payload as LicitacaoTooltipRow | undefined
  if (!row) return null
  const nome = row.fullNome ?? "—"
  const title = `#${row.rank ?? "—"} · ${nome}${row.cnpj ? ` (${row.cnpj})` : ""}`
  const valor = Number(row.totalValorLicitadoCentavos ?? 0)
  return (
    <RechartsTooltipCard
      title={title}
      value={formatBRLFromCentavos(Number.isFinite(valor) ? valor : 0)}
    />
  )
}

export function TopByLicitacaoValorChart({ items }: TopByLicitacaoValorChartProps) {
  const data = useMemo(
    () =>
      items.map((row, i) => ({
        rank: i + 1,
        label: shortLabel(row.nome || row.cnpj),
        fullNome: row.nome || row.cnpj,
        cnpj: row.cnpj,
        totalValorLicitadoCentavos: row.totalValorLicitadoCentavos,
      })),
    [items],
  )

  return (
    <div className="flex h-full min-h-0 flex-col rounded-lg border border-border bg-card p-4 shadow-sm">
      <div className="mb-4 shrink-0 space-y-1">
        <h3 className="text-sm font-medium">
          Valor licitado (licitações &gt; R$ 50 mi)
        </h3>
        <p className="text-xs text-muted-foreground">
          Soma de valor licitado nas licitações com valor estimado ou licitado
          acima de R$ 50 milhões — sem usar tabela de contratos.
        </p>
      </div>
      {data.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum dado.</p>
      ) : (
        <div
          className="w-full min-w-0 shrink-0"
          style={{ height: Math.min(440, 56 + data.length * 40) }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={data}
              margin={{ top: 4, right: 12, left: 4, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                type="number"
                tick={{ fontSize: 11 }}
                className="text-muted-foreground"
                tickFormatter={(v: number) => formatBRLFromCentavos(v)}
              />
              <YAxis
                type="category"
                dataKey="label"
                width={148}
                tick={{ fontSize: 11 }}
                className="text-muted-foreground"
                interval={0}
              />
              <Tooltip
                content={LicitacaoValorTooltip}
                wrapperStyle={{ outline: "none" }}
                cursor={{ fill: "var(--muted)", opacity: 0.2 }}
              />
              <Bar
                dataKey="totalValorLicitadoCentavos"
                name="Valor licitado"
                fill="var(--chart-2)"
                radius={[0, 4, 4, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
