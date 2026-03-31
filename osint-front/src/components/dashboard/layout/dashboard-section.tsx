import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

import type { DashboardSectionAccent } from "./dashboard-accents"

const accentGlow: Record<DashboardSectionAccent, string> = {
  violet: "from-violet-500/12 dark:from-violet-400/10",
  emerald: "from-emerald-500/12 dark:from-emerald-400/10",
  amber: "from-amber-500/12 dark:from-amber-400/10",
  sky: "from-sky-500/12 dark:from-sky-400/10",
  rose: "from-rose-500/12 dark:from-rose-400/10",
  fuchsia: "from-fuchsia-500/12 dark:from-fuchsia-400/10",
}

type DashboardSectionProps = {
  accent: DashboardSectionAccent
  title?: string
  description?: ReactNode
  header?: ReactNode
  children: ReactNode
  className?: string
}

export function DashboardSection({
  accent,
  title,
  description,
  header,
  children,
  className,
}: DashboardSectionProps) {
  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-2xl border border-border/70 bg-card/85 p-px backdrop-blur-[2px]",
        className,
      )}
    >
      <div
        className={cn(
          "pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gradient-to-br to-transparent opacity-90 blur-2xl",
          accentGlow[accent],
        )}
        aria-hidden
      />
      <div className="relative rounded-[calc(var(--radius-2xl)-1px)] bg-card/95 p-5 sm:p-6">
        {header ? (
          <div className="mb-5 space-y-1">{header}</div>
        ) : (
          (title ?? description) && (
            <header className="mb-5 space-y-1">
              {title ? (
                <h2 className="text-lg font-semibold tracking-tight text-foreground">
                  {title}
                </h2>
              ) : null}
              {description ? (
                <div className="text-sm text-muted-foreground">{description}</div>
              ) : null}
            </header>
          )
        )}
        <div className="space-y-4">{children}</div>
      </div>
    </section>
  )
}
