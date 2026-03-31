/**
 * Valores monetários da API vêm como inteiros em centavos.
 * Ex.: 1_234_567 → R$ 12.345,67
 */
const brlFromCentavos = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatBRLFromCentavos(centavos: number): string {
  return brlFromCentavos.format(centavos / 100)
}

/** CNPJ com máscara XX.XXX.XXX/XXXX-XX; se não tiver 14 dígitos, devolve o texto original. */
export function formatCnpj(input: string): string {
  const digits = input.replace(/\D/g, "")
  if (digits.length !== 14) return input.trim() || "—"
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12, 14)}`
}

export function formatIsoDate(isoOrDate: string): string {
  if (!isoOrDate) return "—"
  const d = isoOrDate.slice(0, 10)
  if (/^\d{4}-\d{2}-\d{2}$/.test(d)) {
    const [y, m, day] = d.split("-")
    return `${day}/${m}/${y}`
  }
  return isoOrDate
}

/** Eixo de gráfico / KPIs: R$ 75,4M, R$ 1,2k */
export function formatBRLCompactFromCentavos(centavos: number): string {
  const brl = centavos / 100
  const abs = Math.abs(brl)
  if (abs >= 1_000_000_000) {
    return `R$ ${(brl / 1_000_000_000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}B`
  }
  if (abs >= 1_000_000) {
    return `R$ ${(brl / 1_000_000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}M`
  }
  if (abs >= 1_000) {
    return `R$ ${(brl / 1_000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}k`
  }
  return brlFromCentavos.format(centavos / 100)
}
