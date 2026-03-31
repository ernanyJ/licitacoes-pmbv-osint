/**
 * Cores estáveis por sigla (hash). Paleta OKLCH com matizes bem distribuídos no
 * círculo (ângulo áureo), mantendo L/C próximos para peso visual parecido em
 * card claro ou escuro — sem ficar só em verde.
 */

/** ~137.5° ≈ 360/φ, espalha bem as cores sem agrupar no mesmo tom */
const GOLDEN_ANGLE_HUE = 137.508

const PALETTE = buildDiversePalette(40)

function buildDiversePalette(n: number): string[] {
  const out: string[] = []
  // Parte do verde-água do tema (~168°) e percorre o espectro
  const hue0 = 168
  for (let i = 0; i < n; i++) {
    const hue = (hue0 + i * GOLDEN_ANGLE_HUE) % 360
    const light = 0.52 + (i % 6) * 0.018
    const chroma = 0.1 + (i % 5) * 0.014
    out.push(
      `oklch(${light.toFixed(3)} ${Math.min(0.17, chroma).toFixed(3)} ${hue.toFixed(1)})`,
    )
  }
  return out
}

function fnv1a32(input: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** Cor de preenchimento da barra: mesma sigla → mesma cor em qualquer período. */
export function colorForSecretariaSigla(sigla: string): string {
  const key = (sigla.trim() || "—").toUpperCase()
  const idx = fnv1a32(key) % PALETTE.length
  return PALETTE[idx]!
}
