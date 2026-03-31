import { getJson } from "./client"
import type {
  CompanyTopByContractsResponse,
  CompanyTopByLicitacaoValorResponse,
} from "./types"

export async function getTopByContracts(
  limit?: number,
): Promise<CompanyTopByContractsResponse> {
  const q = new URLSearchParams()
  if (limit != null) q.set("limit", String(limit))
  const suffix = q.toString() ? `?${q}` : ""
  return getJson<CompanyTopByContractsResponse>(
    `/companies/top-by-contracts${suffix}`,
  )
}

export async function getTopByLicitacaoValor(
  limit?: number,
): Promise<CompanyTopByLicitacaoValorResponse> {
  const q = new URLSearchParams()
  if (limit != null) q.set("limit", String(limit))
  const suffix = q.toString() ? `?${q}` : ""
  return getJson<CompanyTopByLicitacaoValorResponse>(
    `/companies/top-by-licitacao-valor${suffix}`,
  )
}

/** @deprecated Use {@link getTopByLicitacaoValor} — este endpoint soma valores de contratos, não o valor da licitação. */
export async function getTopByRevenue(
  limit?: number,
): Promise<CompanyTopByContractsResponse> {
  const q = new URLSearchParams()
  if (limit != null) q.set("limit", String(limit))
  const suffix = q.toString() ? `?${q}` : ""
  return getJson<CompanyTopByContractsResponse>(
    `/companies/top-by-revenue${suffix}`,
  )
}
