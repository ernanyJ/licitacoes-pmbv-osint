import { useEffect, useState } from "react"

import { ApiError, getTopByContracts, getTopByLicitacaoValor } from "@/lib/api"
import { formatBRLFromCentavos } from "@/lib/format"

import { DashboardSection } from "../layout/dashboard-section"
import { StatCard } from "../widgets/stat-card"
import { TopByLicitacaoValorChart } from "../widgets/top-by-licitacao-valor-chart"
import { TopCompaniesList } from "../widgets/top-companies-list"

export function OverviewSection() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sumContratos, setSumContratos] = useState(0)
  const [sumValorLicitadoRanking, setSumValorLicitadoRanking] = useState(0)
  const [maxContratosEmpresa, setMaxContratosEmpresa] = useState(0)
  const [topContracts, setTopContracts] = useState<
    Awaited<ReturnType<typeof getTopByContracts>>["items"]
  >([])
  const [topLicitacaoValor, setTopLicitacaoValor] = useState<
    Awaited<ReturnType<typeof getTopByLicitacaoValor>>["items"]
  >([])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    ;(async () => {
      try {
        const [byContracts, byLicitacaoValor] = await Promise.all([
          getTopByContracts(10),
          getTopByLicitacaoValor(10),
        ])
        if (cancelled) return
        setTopContracts(byContracts.items)
        setTopLicitacaoValor(byLicitacaoValor.items)
        setSumContratos(
          byContracts.items.reduce((s, i) => s + i.totalContratos, 0),
        )
        setSumValorLicitadoRanking(
          byLicitacaoValor.items.reduce(
            (s, i) => s + i.totalValorLicitadoCentavos,
            0,
          ),
        )
        setMaxContratosEmpresa(
          byContracts.items.reduce(
            (m, i) => Math.max(m, i.totalContratos),
            0,
          ),
        )
      } catch (e) {
        if (cancelled) return
        setError(e instanceof ApiError ? e.message : "Falha ao carregar resumo.")
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  if (loading) {
    return (
      <DashboardSection accent="violet" title="Resumo">
        <p className="text-sm text-muted-foreground">Carregando…</p>
      </DashboardSection>
    )
  }

  if (error) {
    return (
      <DashboardSection accent="violet" title="Resumo">
        <p className="text-sm text-destructive">{error}</p>
      </DashboardSection>
    )
  }

  return (
    <DashboardSection
      accent="violet"
      title="Resumo"
      description="Totais derivados dos rankings (top 10): contratos e valores licitados em licitações detalhadas."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          tone="contracts"
          label="Contratos (top 10)"
          value={String(sumContratos)}
          hint="Soma de contratos no ranking"
        />
        <StatCard
          tone="money"
          label="Valor licitado (top 10, grandes)"
          value={formatBRLFromCentavos(sumValorLicitadoRanking)}
          hint="Soma dos valores licitados no ranking (sem contratos)"
        />
        <StatCard
          tone="ranking"
          label="Empresas ranqueadas"
          value={`${topContracts.length} / ${topLicitacaoValor.length}`}
          hint="Por contratos · por valor licitado"
        />
        <StatCard
          tone="record"
          label="Maior volume (contratos)"
          value={String(maxContratosEmpresa)}
          hint="Maior total de contratos entre as do ranking"
        />
      </div>
      <div className="grid gap-4 lg:grid-cols-2 lg:items-stretch [&>_*]:min-h-0">
        <TopCompaniesList
          title="Top por quantidade de contratos"
          items={topContracts}
          scrollable
        />
        <TopByLicitacaoValorChart items={topLicitacaoValor} />
      </div>
    </DashboardSection>
  )
}
