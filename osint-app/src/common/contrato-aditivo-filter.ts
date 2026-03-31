/**
 * Heurística alinhada ao SQL em scripts/analysis e ao módulo analysis.
 * Ajuste após rodar o profile de tipos se a fonte usar outros rótulos.
 */
export function isAditivoTipo(tipo: string | null | undefined): boolean {
    const t = tipo?.trim().toLowerCase() ?? "";
    if (t.length === 0) return false;
    if (t.includes("aditiv")) return true;
    if (t.includes("acréscimo") || t.includes("acrescimo")) return true;
    if (t.includes("reequilíbrio") || t.includes("reequilibrio")) return true;
    return false;
}

/** Predicado SQL (PostgreSQL) para coluna de contrato `c.tipo`, espelhando `isAditivoTipo`. */
export const aditivoTipoSqlPredicate = `
(
  lower(coalesce(c.tipo, '')) ~ 'aditiv'
  OR lower(coalesce(c.tipo, '')) ~ 'acresc'
  OR lower(coalesce(c.tipo, '')) ~ 'acrésc'
  OR lower(coalesce(c.tipo, '')) ~ 'reequilib'
  OR lower(coalesce(c.tipo, '')) ~ 'reequilíb'
)
`.trim();
