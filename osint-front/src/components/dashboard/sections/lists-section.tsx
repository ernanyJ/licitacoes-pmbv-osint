import { useEffect, useState } from "react"

import { ApiError, listFiscals, listLicitation } from "@/lib/api"

import { DashboardSection } from "../layout/dashboard-section"
import { FiscalTable } from "../widgets/fiscal-table"
import { LicitationTable } from "../widgets/licitation-table"

const PAGE_SIZE = 8

export function ListsSection() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [licitacoes, setLicitacoes] = useState<
    Awaited<ReturnType<typeof listLicitation>>["page"]["items"]
  >([])
  const [fiscais, setFiscais] = useState<
    Awaited<ReturnType<typeof listFiscals>>["page"]["items"]
  >([])
  const [licTotal, setLicTotal] = useState(0)
  const [fiscTotal, setFiscTotal] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    ;(async () => {
      try {
        const [lic, fis] = await Promise.all([
          listLicitation(1, PAGE_SIZE),
          listFiscals(1, PAGE_SIZE),
        ])
        if (cancelled) return
        setLicitacoes(lic.page.items)
        setLicTotal(lic.page.total)
        setFiscais(fis.page.items)
        setFiscTotal(fis.page.total)
      } catch (e) {
        if (cancelled) return
        setError(e instanceof ApiError ? e.message : "Falha ao carregar listas.")
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <DashboardSection
      accent="amber"
      title="Amostras"
      description="Pré-visualização paginada das tabelas; use a API para filtros e páginas completas."
    >
      {loading ? (
        <p className="text-sm text-muted-foreground">Carregando…</p>
      ) : error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : (
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-100">
                Licitações
              </h3>
              <span className="font-mono text-xs text-muted-foreground">
                Total no banco: {licTotal}
              </span>
            </div>
            <LicitationTable rows={licitacoes} />
          </div>
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-100">
                Fiscais agregados
              </h3>
              <span className="font-mono text-xs text-muted-foreground">
                Total no banco: {fiscTotal}
              </span>
            </div>
            <FiscalTable rows={fiscais} />
          </div>
        </div>
      )}
    </DashboardSection>
  )
}
