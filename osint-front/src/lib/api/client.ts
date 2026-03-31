/**
 * HTTP client for the OSINT API.
 * Set VITE_API_BASE (e.g. /api in dev behind Vite proxy, or full URL in production behind a reverse proxy).
 */
const rawBase = import.meta.env.VITE_API_BASE ?? "/api"

function normalizeBase(base: string): string {
  return base.replace(/\/+$/, "")
}

export function apiUrl(path: string): string {
  const base = normalizeBase(rawBase)
  const p = path.startsWith("/") ? path : `/${path}`
  if (!base) return p
  return `${base}${p}`
}

export class ApiError extends Error {
  readonly status: number
  readonly body?: string

  constructor(message: string, status: number, body?: string) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.body = body
  }
}

export async function getJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(apiUrl(path), {
    ...init,
    headers: {
      Accept: "application/json",
      ...init?.headers,
    },
  })

  const text = await res.text()
  if (!res.ok) {
    throw new ApiError(
      text || res.statusText || `Request failed (${res.status})`,
      res.status,
      text,
    )
  }

  if (!text) {
    return undefined as T
  }

  try {
    return JSON.parse(text) as T
  } catch {
    throw new ApiError("Invalid JSON in response", res.status, text)
  }
}
