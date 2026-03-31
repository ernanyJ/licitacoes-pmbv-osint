import type { FiscalAggregatedRow } from "@/lib/api/types"

type FiscalTableProps = {
  rows: FiscalAggregatedRow[]
}

export function FiscalTable({ rows }: FiscalTableProps) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full min-w-[480px] text-left text-sm">
        <thead className="border-b border-border bg-muted/50">
          <tr>
            <th className="px-3 py-2 font-medium">Matrícula</th>
            <th className="px-3 py-2 font-medium">Nome</th>
            <th className="px-3 py-2 font-medium">Licitações</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.matricula} className="border-b border-border/60 last:border-0">
              <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">
                {row.matricula}
              </td>
              <td className="px-3 py-2">{row.nome}</td>
              <td className="px-3 py-2 font-mono tabular-nums">
                {row.totalLicitacoes}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
