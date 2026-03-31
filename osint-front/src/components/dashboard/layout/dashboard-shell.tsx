import type { ReactNode } from "react"
import { Scale } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

const TRANSPARENCIA_URL = "https://transparencia.boavista.rr.gov.br/"

type DashboardShellProps = {
  title: string
  description?: string
  /** Conteúdo extra abaixo da descrição (chips, badges, etc.) */
  headerExtra?: ReactNode
  children: ReactNode
}

export function DashboardShell({
  title,
  description,
  headerExtra,
  children,
}: DashboardShellProps) {
  return (
    <div className="relative min-h-svh overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_120%_80%_at_50%_-30%,oklch(0.62_0.22_280/0.14),transparent_55%)] dark:bg-[radial-gradient(ellipse_120%_80%_at_50%_-30%,oklch(0.55_0.18_280/0.22),transparent_55%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_90%_60%_at_100%_50%,oklch(0.72_0.14_195/0.1),transparent_50%)] dark:bg-[radial-gradient(ellipse_90%_60%_at_100%_50%,oklch(0.55_0.12_195/0.2),transparent_50%)]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_0%_80%,oklch(0.75_0.12_55/0.08),transparent_45%)] dark:bg-[radial-gradient(ellipse_70%_50%_at_0%_80%,oklch(0.6_0.1_55/0.1),transparent_45%)]"
        aria-hidden
      />

      <div className="relative mx-auto flex min-h-svh max-w-7xl flex-col gap-8 p-6">
        <header className="border-b border-border/60 pb-8">
          <p className="mb-2 font-mono text-[0.65rem] uppercase tracking-widest text-violet-600/90 dark:text-violet-400/90">
            Painel analítico
          </p>
          <h1 className="text-balance bg-gradient-to-r from-foreground via-violet-600 to-sky-600 bg-clip-text text-3xl font-bold tracking-tight text-transparent dark:from-foreground dark:via-violet-300 dark:to-cyan-300 sm:text-4xl">
            {title}
          </h1>
          {description ? (
            <p className="mt-3 max-w-3xl text-pretty text-muted-foreground sm:text-base">
              {description}
            </p>
          ) : null}
          {headerExtra ? <div className="mt-4">{headerExtra}</div> : null}
        </header>

        <div className="flex flex-1 flex-col gap-8">{children}</div>

        <footer className="border-t border-border/60 bg-gradient-to-r from-transparent via-muted/30 to-transparent pt-6">
          <p className="mb-2 font-mono text-xs text-muted-foreground">
            Press <kbd className="rounded-md border border-border bg-muted/80 px-1.5 py-0.5 font-mono text-[0.7rem] text-foreground">d</kbd> to toggle theme
          </p>
          <p className="text-xs text-muted-foreground/80">
            API em <span className="font-mono text-violet-600/90 dark:text-violet-400/90">/api</span> (proxy do Vite). Neo4j: sincronize com{" "}
            <code className="rounded bg-muted px-1 py-0.5 font-mono text-[0.7rem] text-foreground">graph:sync</code> no backend.
          </p>
        </footer>
      </div>

      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="secondary"
              size="icon-lg"
              className="fixed right-5 bottom-5 z-40 h-12 w-12 rounded-full border-border/80 bg-card/90 shadow-lg ring-1 ring-foreground/10 backdrop-blur-sm hover:bg-card"
              aria-label="Aviso sobre fonte dos dados"
            >
              <Scale className="size-5 text-violet-600 dark:text-violet-400" aria-hidden />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="left" align="end" className="max-w-[16.5rem] space-y-2 text-left">
            <p>
              Os dados deste painel podem estar incompletos ou desatualizados. Sempre confira na fonte oficial antes de usar em qualquer
              contexto.
            </p>
            <a
              href={TRANSPARENCIA_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block font-medium text-primary underline-offset-2 hover:underline"
            >
              Portal da Transparência (Boa Vista)
            </a>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  )
}
