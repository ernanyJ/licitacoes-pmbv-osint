import { useState } from "react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

import { DashboardShell } from "./layout/dashboard-shell"
import { GraphSection } from "./sections/graph-section"
import { ListsSection } from "./sections/lists-section"
import { OverviewSection } from "./sections/overview-section"
import { SecretariasSection } from "./sections/secretarias-section"
import { TimeseriesSection } from "./sections/timeseries-section"
import { AiInsightsPanel } from "./widgets/ai-insights-panel"
import { LicitationSearchBar } from "./widgets/licitation-search-bar"

const TRANSPARENCIA_URL = "https://transparencia.boavista.rr.gov.br/"

const scopePills = [
  { label: "Secretarias & gastos", className: "border-emerald-500/30 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200" },
  { label: "Resumo & rankings", className: "border-violet-500/30 bg-violet-500/15 text-violet-800 dark:text-violet-200" },
  { label: "Grafo Neo4j", className: "border-fuchsia-500/30 bg-fuchsia-500/15 text-fuchsia-800 dark:text-fuchsia-200" },
  { label: "Séries temporais", className: "border-sky-500/30 bg-sky-500/15 text-sky-800 dark:text-sky-200" },
  { label: "Amostras (tabelas)", className: "border-amber-500/30 bg-amber-500/15 text-amber-900 dark:text-amber-200" },
] as const

export function DashboardPage() {
  const [disclaimerOpen, setDisclaimerOpen] = useState(true)

  return (
    <>
      <AlertDialog open={disclaimerOpen} onOpenChange={setDisclaimerOpen}>
        <AlertDialogContent
          onEscapeKeyDown={(e) => e.preventDefault()}
          className="max-h-[min(90vh,32rem)] overflow-y-auto sm:max-w-lg"
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Aviso sobre o uso deste painel</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="flex flex-col gap-3 text-left">
                <p>
                  Este projeto oferece apenas uma <strong className="font-medium text-foreground">visão organizada</strong> de{" "}
                  <strong className="font-medium text-foreground">dados já públicos</strong>, divulgados pela administração municipal. Não
                  constitui investigação, denúncia, acusação ou juízo de valor sobre licitações, contratos ou pessoas.
                </p>
                <p>
                  Os dados agregados ou exibidos aqui podem conter <strong className="font-medium text-foreground">erros, atrasos ou
                  divergências</strong> em relação à fonte oficial. Nada neste painel deve ser interpretado como imputação de ilícito,
                  corrupção ou conduta irregular — o objetivo é facilitar a consulta e a análise transparente de informações públicas.
                </p>
                <p>
                  Para qualquer decisão, reportagem ou questionamento, <strong className="font-medium text-foreground">confira sempre
                  na fonte oficial</strong>:{" "}
                  <a
                    href={TRANSPARENCIA_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-primary underline-offset-2 hover:underline"
                  >
                    Portal da Transparência — Prefeitura Municipal de Boa Vista
                  </a>
                  .
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction type="button">Entendido</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DashboardShell
        title="OSINT — Painel"
        description="Visão consolidada de licitações, empresas, fiscais e gastos por unidade gestora. Secretarias mostram gasto agregado por período; o ranking por valor licitado usa licitacoes_detalhes (grandes licitações)."
        headerExtra={
          <div className="flex flex-col gap-5">
            <LicitationSearchBar />
            <div className="flex flex-wrap gap-2">
              {scopePills.map((pill) => (
                <span
                  key={pill.label}
                  className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium shadow-sm ${pill.className}`}
                >
                  {pill.label}
                </span>
              ))}
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              A seção <span className="font-medium text-foreground">Grafo</span> exibe métricas Neo4j e exploração local. O ranking por valor
              consolidado reflete apenas as licitações detalhadas; ajuste o período nas secretarias para comparar com a série temporal da UG.
            </p>
          </div>
        }
      >
        <AiInsightsPanel />
        <SecretariasSection />
        <OverviewSection />
        <GraphSection />
        <TimeseriesSection />
        <ListsSection />
      </DashboardShell>
    </>
  )
}
