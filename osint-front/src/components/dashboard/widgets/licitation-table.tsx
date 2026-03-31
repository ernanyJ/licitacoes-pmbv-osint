import type { LicitationRow } from "@/lib/api/types"
import { formatBRLFromCentavos, formatIsoDate } from "@/lib/format"

type LicitationTableProps = {
  rows: LicitationRow[]
}

export function LicitationTable({ rows }: LicitationTableProps) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-border bg-muted/50">
          <tr>
            <th className="px-3 py-2 font-medium">Abertura</th>
            <th className="px-3 py-2 font-medium">Processo</th>
            <th className="px-3 py-2 font-medium">Modalidade</th>
            <th className="px-3 py-2 font-medium">Valor</th>
            <th className="px-3 py-2 font-medium">Situação</th>
            <th className="px-3 py-2 font-medium">Objeto</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-border/60 last:border-0">
              <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">
                {formatIsoDate(row.dataAbertura)}
              </td>
              <td className="px-3 py-2 font-mono text-xs">{row.nProcesso}</td>
              <td className="px-3 py-2">{row.modalidade}</td>
              <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">
                {formatBRLFromCentavos(row.valor)}
              </td>
              <td className="max-w-[140px] truncate px-3 py-2 text-xs">
                {row.situacaoLicitacao}
              </td>
              <td className="max-w-md truncate px-3 py-2 text-xs text-muted-foreground">
                {row.objeto}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
