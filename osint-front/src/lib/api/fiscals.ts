import { getJson } from "./client"
import type { PaginatedFiscalResponse } from "./types"

export async function listFiscals(
  page = 1,
  limit = 10,
): Promise<PaginatedFiscalResponse> {
  const q = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  })
  return getJson<PaginatedFiscalResponse>(`/fiscals?${q}`)
}
