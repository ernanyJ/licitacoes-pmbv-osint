import { ApiError, getJson } from "./client"
import type { DashboardAiInsightsResponse, InsightsErrorBody } from "./types"

export type GetDashboardAiInsightsOptions = {
  /** Ignora cache de 30 min no backend e força nova chamada ao Gemini (mesmo período). */
  refresh?: boolean
  /** Período da análise (YYYY-MM-DD). Ambos opcionais: default = último ano (API). */
  from?: string
  to?: string
}

export async function getDashboardAiInsights(
  options?: GetDashboardAiInsightsOptions,
): Promise<DashboardAiInsightsResponse> {
  const q = new URLSearchParams()
  if (options?.refresh) q.set("refresh", "1")
  if (options?.from?.trim()) q.set("from", options.from.trim())
  if (options?.to?.trim()) q.set("to", options.to.trim())
  const suffix = q.toString() ? `?${q}` : ""
  try {
    return await getJson<DashboardAiInsightsResponse>(
      `/insights/dashboard-ai${suffix}`,
    )
  } catch (e) {
    if (e instanceof ApiError && e.body) {
      try {
        const parsed = JSON.parse(e.body) as InsightsErrorBody
        if (parsed?.message) {
          throw new ApiError(parsed.message, e.status, e.body)
        }
      } catch (inner) {
        if (inner instanceof ApiError) throw inner
      }
    }
    throw e
  }
}
