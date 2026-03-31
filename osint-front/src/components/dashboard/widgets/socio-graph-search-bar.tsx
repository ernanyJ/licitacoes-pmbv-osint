import { Search } from "lucide-react"
import { useCallback, useEffect, useId, useRef, useState } from "react"

import { ApiError, searchGraphSocios, type GraphSocioSearchRow } from "@/lib/api"
import { cn } from "@/lib/utils"

const DEBOUNCE_MS = 380
const RESULT_LIMIT = 12

type SocioGraphSearchBarProps = {
  /** socioKey atualmente usado no subgrafo (para limpar o campo ao trocar de aba) */
  activeSocioKey?: string
  /** Ao escolher um sócio: preenche socioKey e o pai carrega o grafo */
  onSelect: (row: GraphSocioSearchRow) => void
  className?: string
}

export function SocioGraphSearchBar({
  activeSocioKey,
  onSelect,
  className,
}: SocioGraphSearchBarProps) {
  const inputId = useId()
  const resultsPanelId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const [value, setValue] = useState("")
  const [debounced, setDebounced] = useState("")
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [rows, setRows] = useState<GraphSocioSearchRow[]>([])
  const [total, setTotal] = useState(0)

  const prevActiveRef = useRef(activeSocioKey)
  useEffect(() => {
    if (prevActiveRef.current !== activeSocioKey && !activeSocioKey) {
      setValue("")
      setDebounced("")
      setRows([])
      setTotal(0)
    }
    prevActiveRef.current = activeSocioKey
  }, [activeSocioKey])

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(value.trim()), DEBOUNCE_MS)
    return () => window.clearTimeout(t)
  }, [value])

  useEffect(() => {
    if (debounced.length < 2) {
      setRows([])
      setTotal(0)
      setLoading(false)
      setError(null)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)
    ;(async () => {
      try {
        const res = await searchGraphSocios(debounced, RESULT_LIMIT)
        if (cancelled) return
        setRows(res.items)
        setTotal(res.total)
      } catch (e) {
        if (cancelled) return
        setRows([])
        setTotal(0)
        setError(e instanceof ApiError ? e.message : "Falha na busca.")
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [debounced])

  useEffect(() => {
    const onDoc = (ev: MouseEvent) => {
      const el = rootRef.current
      if (!el || !(ev.target instanceof Node) || el.contains(ev.target)) return
      setOpen(false)
    }
    document.addEventListener("mousedown", onDoc)
    return () => document.removeEventListener("mousedown", onDoc)
  }, [])

  const pickRow = useCallback(
    (row: GraphSocioSearchRow) => {
      onSelect(row)
      setValue(row.nome?.trim() ? row.nome : row.socioKey.slice(0, 48))
      setOpen(false)
      inputRef.current?.blur()
    },
    [onSelect],
  )

  const showPanel = open && (debounced.length >= 2 || loading || error != null)

  return (
    <div ref={rootRef} className={cn("w-full min-w-0 flex-1", className)}>
      <label className="sr-only" htmlFor={inputId}>
        Buscar sócio por nome ou documento
      </label>
      <div className="relative">
        <div
          className={cn(
            "flex items-center gap-2 rounded-xl border border-fuchsia-500/25 bg-background/80 px-3 py-2 shadow-sm backdrop-blur-sm transition-[box-shadow,border-color]",
            open && "border-fuchsia-500/45 ring-2 ring-fuchsia-500/20",
          )}
        >
          <Search
            className="h-4 w-4 shrink-0 text-fuchsia-600/80 dark:text-fuchsia-400/80"
            aria-hidden
          />
          <input
            ref={inputRef}
            id={inputId}
            type="search"
            autoComplete="off"
            placeholder="Buscar sócio por nome, documento ou trecho do socioKey…"
            value={value}
            onChange={(e) => {
              setValue(e.target.value)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            aria-expanded={showPanel}
            aria-controls={resultsPanelId}
            aria-autocomplete="list"
          />
          {loading ? (
            <span className="shrink-0 text-xs text-muted-foreground">Buscando…</span>
          ) : null}
        </div>

        {showPanel ? (
          <div
            id={resultsPanelId}
            role="listbox"
            className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[min(60vh,22rem)] overflow-auto rounded-xl border border-border/80 bg-popover/95 p-2 shadow-lg backdrop-blur-md"
          >
            {error ? (
              <p className="px-2 py-3 text-sm text-destructive">{error}</p>
            ) : loading && rows.length === 0 ? (
              <p className="px-2 py-3 text-sm text-muted-foreground">Carregando resultados…</p>
            ) : debounced.length < 2 ? (
              <p className="px-2 py-3 text-sm text-muted-foreground">
                Digite pelo menos 2 caracteres.
              </p>
            ) : rows.length === 0 ? (
              <p className="px-2 py-3 text-sm text-muted-foreground">
                Nenhum sócio encontrado para “{debounced}”.
              </p>
            ) : (
              <>
                <p className="border-b border-border/60 px-2 pb-2 text-xs text-muted-foreground">
                  {total} resultado{total === 1 ? "" : "s"}
                  {total > RESULT_LIMIT ? ` (mostrando ${RESULT_LIMIT})` : ""}
                </p>
                <ul className="divide-y divide-border/50">
                  {rows.map((row) => (
                    <li key={row.socioKey} role="option">
                      <button
                        type="button"
                        className="w-full rounded-lg px-2 py-2.5 text-left transition hover:bg-muted/50"
                        onClick={() => pickRow(row)}
                      >
                        <p className="text-sm font-medium leading-snug text-foreground">
                          {row.nome?.trim() || "— (sem nome)"}
                        </p>
                        <p className="mt-1 font-mono text-[0.65rem] text-muted-foreground">
                          {row.documento ? `${row.documento} · ` : null}
                          {row.qualificacao ? `${row.qualificacao} · ` : null}
                          {row.empresasDistintas} empresa
                          {row.empresasDistintas === 1 ? "" : "s"}
                        </p>
                        <p className="mt-1 line-clamp-2 break-all font-mono text-[0.6rem] text-muted-foreground/90">
                          {row.socioKey}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        ) : null}
      </div>
    </div>
  )
}
