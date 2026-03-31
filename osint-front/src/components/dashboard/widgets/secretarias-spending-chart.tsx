import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts"

import type { AggregatedSecretaria } from "@/lib/aggregate-unidade-gestora"
import {
  formatBRLCompactFromCentavos,
  formatBRLFromCentavos,
} from "@/lib/format"
import { colorForSecretariaSigla } from "@/lib/secretaria-chart-colors"

import { RechartsTooltipCard } from "./recharts-tooltip-card"

type SecretariasSpendingChartProps = {
  rows: AggregatedSecretaria[]
  /** Limita barras no gráfico; totais vêm do conjunto completo na seção */
  maxBars?: number
}

type TooltipRow = {
  sigla?: string
  nome?: string
  valorGastoCentavos?: number
}

function SecretariaTooltip({
  active,
  payload,
}: Pick<TooltipContentProps<number, string>, "active" | "payload">) {
  if (!active || !payload?.length) return null
  const row = payload[0]?.payload as TooltipRow | undefined
  if (!row) return null
  const title = row.nome?.trim()
    ? `${row.sigla ?? "—"} — ${row.nome}`
    : String(row.sigla ?? "—")
  const valor = Number(row.valorGastoCentavos ?? 0)
  return (
    <RechartsTooltipCard
      title={title}
      value={formatBRLFromCentavos(Number.isFinite(valor) ? valor : 0)}
    />
  )
}

export function SecretariasSpendingChart({
  rows,
  maxBars = 16,
}: SecretariasSpendingChartProps) {
  const chartData = rows.slice(0, maxBars).map((r) => {
    const sigla = r.sigla || "—"
    return {
      sigla,
      nome: r.nome,
      valorGastoCentavos: r.valorGastoCentavos,
      barColor: colorForSecretariaSigla(sigla),
    }
  })

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="mb-4 flex flex-col gap-1">
        <h3 className="text-sm font-medium">Gasto total por secretaria (R$)</h3>
        {rows.length > maxBars ? (
          <p className="mt-1 text-xs text-muted-foreground">
            Exibindo as {maxBars} siglas com maior valor no período ({rows.length}{" "}
            siglas distintas após agrupar UGs).
          </p>
        ) : null}
      </div>
      {chartData.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Sem gastos no intervalo selecionado.
        </p>
      ) : (
        <div className="h-[min(420px,70vh)] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 8, right: 12, left: 4, bottom: 56 }}
            >
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey="sigla"
                tick={{ fontSize: 11 }}
                className="text-muted-foreground"
                interval={0}
                angle={-32}
                textAnchor="end"
                height={68}
              />
              <YAxis
                tick={{ fontSize: 11 }}
                className="text-muted-foreground"
                tickFormatter={(v: number) =>
                  formatBRLCompactFromCentavos(v)
                }
                width={72}
              />
              <Tooltip
                content={SecretariaTooltip}
                wrapperStyle={{ outline: "none" }}
                cursor={{ fill: "var(--muted)", opacity: 0.2 }}
              />
              <Bar
                dataKey="valorGastoCentavos"
                name="Valor gasto"
                radius={[6, 6, 0, 0]}
                stroke="oklch(1 0 0 / 12%)"
                strokeWidth={1}
              >
                {chartData.map((row) => (
                  <Cell key={row.sigla} fill={row.barColor} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      {chartData.length > 0 ? (
        <ul
          className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-border/70 pt-3"
          aria-label="Legenda por secretaria"
        >
          {chartData.map((row) => (
            <li
              key={row.sigla}
              className="flex items-center gap-2 text-[0.65rem] text-muted-foreground"
            >
              <span
                className="size-2.5 shrink-0 rounded-sm ring-1 ring-foreground/10"
                style={{ backgroundColor: row.barColor }}
                aria-hidden
              />
              <span className="font-mono text-foreground">{row.sigla}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
