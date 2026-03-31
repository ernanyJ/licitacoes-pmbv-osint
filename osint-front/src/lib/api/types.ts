/** Matches osint-app paginatedEnvelope shape */
export type PaginatedEnvelope<T> = {
  page: {
    number: number
    limit: number
    total: number
    totalPages: number
    items: T[]
  }
}

export type TimeseriesGranularity = "day" | "month" | "year"

export type UnidadeGestoraTimeseriesPoint = {
  period: string
  unidadeGestoraId: number
  sigla: string
  nome: string
  /** Centavos (inteiro) */
  valorGastoCentavos: number
  licitacoesAbertas: number
  contratosNoPeriodo: number
}

export type UnidadeGestoraTimeseriesResponse = {
  granularity: TimeseriesGranularity
  from: string
  to: string
  items: UnidadeGestoraTimeseriesPoint[]
}

export type CompanyTopItem = {
  cnpj: string
  nome: string
  totalContratos: number
  /** Soma em centavos (inteiro) */
  totalValorCentavos: number
}

export type CompanyTopByContractsResponse = {
  items: CompanyTopItem[]
}

/** Valor licitado agregado (grandes licitações), sem contratos */
export type CompanyTopLicitacaoValorItem = {
  nome: string
  cnpj: string
  totalValorLicitadoCentavos: number
}

export type CompanyTopByLicitacaoValorResponse = {
  items: CompanyTopLicitacaoValorItem[]
}

export type LicitationRow = {
  id: number
  dataAbertura: string
  objeto: string
  modalidade: string
  nProcesso: string
  /** Valor em centavos (inteiro), conforme API */
  valor: number
  situacaoLicitacao: string
}

export type PaginatedLicitationResponse = PaginatedEnvelope<LicitationRow>

export type FiscalAggregatedRow = {
  matricula: string
  nome: string
  totalLicitacoes: number
}

export type PaginatedFiscalResponse = PaginatedEnvelope<FiscalAggregatedRow>

export type DashboardAiInsightKind = "alert" | "anomaly" | "observation"

export type DashboardAiInsightSeverity = "high" | "medium" | "low"

export type DashboardAiInsightItem = {
  kind: DashboardAiInsightKind
  severity: DashboardAiInsightSeverity
  title: string
  description: string
}

export type DashboardAiInsightsResponse = {
  summary: string
  items: DashboardAiInsightItem[]
  generatedAt: string
  model?: string
  periodo: { from: string; to: string }
  cached: boolean
}

export type InsightsErrorBody = {
  message: string
}
