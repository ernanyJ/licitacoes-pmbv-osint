import type { UnidadeGestoraTimeseriesPoint } from "@/lib/api/types"

export type AggregatedSecretaria = {
  /** Sigla para exibição (primeira ocorrência no merge) */
  sigla: string
  nome: string
  valorGastoCentavos: number
  licitacoesAbertas: number
  contratosNoPeriodo: number
}

/** Chave de agrupamento: mesma sigla (case-insensitive); UGs sem sigla ficam separadas por id. */
function groupKey(p: UnidadeGestoraTimeseriesPoint): string {
  const s = p.sigla?.trim()
  if (s) return s.toUpperCase()
  return `\0ug:${p.unidadeGestoraId}`
}

function pickLongerNome(a: string, b: string): string {
  const ta = a.trim()
  const tb = b.trim()
  if (tb.length > ta.length) return tb
  return ta || tb
}

/**
 * Agrega a série temporal por **sigla** (várias unidades gestoras com a mesma
 * sigla viram uma linha só). Evita duplicar barras no gráfico.
 */
export function aggregateTimeseriesBySigla(
  items: UnidadeGestoraTimeseriesPoint[],
): AggregatedSecretaria[] {
  const map = new Map<string, AggregatedSecretaria>()
  for (const p of items) {
    const key = groupKey(p)
    const displaySigla = p.sigla?.trim() || "—"
    const cur = map.get(key)
    if (!cur) {
      map.set(key, {
        sigla: displaySigla,
        nome: p.nome ?? "",
        valorGastoCentavos: p.valorGastoCentavos,
        licitacoesAbertas: p.licitacoesAbertas,
        contratosNoPeriodo: p.contratosNoPeriodo,
      })
    } else {
      cur.valorGastoCentavos += p.valorGastoCentavos
      cur.licitacoesAbertas += p.licitacoesAbertas
      cur.contratosNoPeriodo += p.contratosNoPeriodo
      cur.nome = pickLongerNome(cur.nome, p.nome ?? "")
    }
  }
  return [...map.values()].sort(
    (a, b) => b.valorGastoCentavos - a.valorGastoCentavos,
  )
}
