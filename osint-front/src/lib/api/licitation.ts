import { getJson } from "./client"
import type { PaginatedLicitationResponse } from "./types"

export async function listLicitation(
  page = 1,
  limit = 10,
): Promise<PaginatedLicitationResponse> {
  const q = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  })
  return getJson<PaginatedLicitationResponse>(`/licitation?${q}`)
}

/** Busca dinâmica no texto do objeto da licitação (parcial, sem distinção de maiúsculas). */
export async function searchLicitationByObjeto(
  q: string,
  page = 1,
  limit = 15,
): Promise<PaginatedLicitationResponse> {
  const params = new URLSearchParams({
    q,
    page: String(page),
    limit: String(limit),
  })
  return getJson<PaginatedLicitationResponse>(`/licitation/search?${params}`)
}
