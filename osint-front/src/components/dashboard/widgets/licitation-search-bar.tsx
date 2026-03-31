import { Search } from "lucide-react"
import { useCallback, useEffect, useId, useRef, useState } from "react"

import { ApiError, searchLicitationByObjeto } from "@/lib/api"
import type { LicitationRow } from "@/lib/api/types"
import { cn } from "@/lib/utils"

const DEBOUNCE_MS = 380
const RESULT_LIMIT = 12

const QUICK_SUGGESTIONS = [
  "aquisição de material",
  "serviços de manutenção",
  "obras e reformas",
  "informática",
  "transporte escolar",
  "medicamentos",
] as const

export function LicitationSearchBar() {
  const inputId = useId()
  const resultsPanelId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const [value, setValue] = useState("")
  const [debounced, setDebounced] = useState("")
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [rows, setRows] = useState<LicitationRow[]>([])
  const [total, setTotal] = useState(0)

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(value.trim()), DEBOUNCE_MS)
    return () => window.clearTimeout(t)
  }, [value])

  useEffect(() => {
    if (debounced.length === 0) {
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
        const res = await searchLicitationByObjeto(debounced, 1, RESULT_LIMIT)
        if (cancelled) return
        setRows(res.page.items)
        setTotal(res.page.total)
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

  const applySuggestion = useCallback((text: string) => {
    const t = text.trim()
    setValue(text)
    setDebounced(t)
    inputRef.current?.focus()
    setOpen(true)
  }, [])

  const showPanel = open && (debounced.length > 0 || loading || error != null)

  return (
    <div ref={rootRef} className="w-full max-w-2xl">
      <label className="sr-only" htmlFor={inputId}>
        Buscar licitações pelo objeto
      </label>
      <div className="relative">
        <div
          className={cn(
            "flex items-center gap-2 rounded-xl border border-violet-500/25 bg-background/80 px-3 py-2 shadow-sm backdrop-blur-sm transition-[box-shadow,border-color]",
            open && "border-violet-500/45 ring-2 ring-violet-500/20",
          )}
        >
          <Search
            className="h-4 w-4 shrink-0 text-violet-600/80 dark:text-violet-400/80"
            aria-hidden
          />
          <input
            ref={inputRef}
            id={inputId}
            type="search"
            autoComplete="off"
            placeholder="Buscar pelo objeto da licitação…"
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
            ) : rows.length === 0 ? (
              <p className="px-2 py-3 text-sm text-muted-foreground">
                Nenhuma licitação encontrada para “{debounced}”.
              </p>
            ) : (
              <>
                <p className="border-b border-border/60 px-2 pb-2 text-xs text-muted-foreground">
                  {total} resultado{total === 1 ? "" : "s"}
                  {total > RESULT_LIMIT ? ` (mostrando ${RESULT_LIMIT})` : ""}
                </p>
                <ul className="divide-y divide-border/50">
                  {rows.map((row) => (
                    <li key={row.id} role="option">
                      <div className="rounded-lg px-2 py-2.5 text-left transition hover:bg-muted/50">
                        <p className="font-mono text-[0.65rem] text-muted-foreground">
                          #{row.id} · {row.nProcesso || "—"} · {row.modalidade || "—"}
                        </p>
                        <p className="mt-1 line-clamp-3 text-sm text-foreground">{row.objeto}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        ) : null}
      </div>

      <div className="mt-2 flex flex-wrap gap-2">
        <span className="w-full text-[0.65rem] font-mono uppercase tracking-widest text-muted-foreground">
          Sugestões rápidas
        </span>
        {QUICK_SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => applySuggestion(s)}
            className="rounded-full border border-border/80 bg-muted/40 px-2.5 py-1 text-xs font-medium text-foreground/90 transition hover:border-violet-500/35 hover:bg-violet-500/10"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}
