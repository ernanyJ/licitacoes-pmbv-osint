import { getJson } from "./client"
import type { TimeseriesGranularity, UnidadeGestoraTimeseriesResponse } from "./types"

export type TimeseriesQuery = {
  from?: string
  to?: string
  granularity?: TimeseriesGranularity
  unidadeGestoraId?: number
}

export async function getTimeseries(
  query: TimeseriesQuery = {},
): Promise<UnidadeGestoraTimeseriesResponse> {
  const q = new URLSearchParams()
  if (query.from) q.set("from", query.from)
  if (query.to) q.set("to", query.to)
  if (query.granularity) q.set("granularity", query.granularity)
  if (query.unidadeGestoraId != null) {
    q.set("unidadeGestoraId", String(query.unidadeGestoraId))
  }
  const suffix = q.toString() ? `?${q}` : ""
  return getJson<UnidadeGestoraTimeseriesResponse>(
    `/unidade-gestora/timeseries${suffix}`,
  )
}
