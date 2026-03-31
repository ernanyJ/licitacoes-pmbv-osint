import { cn } from "@/lib/utils"

/** Cor de fundo sutil — escolha pelo significado da métrica */
export type StatCardTone =
  | "money"
  | "contracts"
  | "process"
  | "ranking"
  | "record"
  | "leader"
  | "nodes"
  | "edges"
  | "labels"
  | "relationTypes"

const toneClass: Record<StatCardTone, string> = {
  money:
    "border-emerald-500/20 bg-emerald-500/[0.07] dark:border-emerald-400/25 dark:bg-emerald-400/[0.09]",
  contracts:
    "border-sky-500/20 bg-sky-500/[0.07] dark:border-sky-400/25 dark:bg-sky-400/[0.09]",
  process:
    "border-amber-500/20 bg-amber-500/[0.07] dark:border-amber-400/25 dark:bg-amber-400/[0.09]",
  ranking:
    "border-violet-500/20 bg-violet-500/[0.07] dark:border-violet-400/25 dark:bg-violet-400/[0.09]",
  record:
    "border-orange-500/20 bg-orange-500/[0.07] dark:border-orange-400/25 dark:bg-orange-400/[0.09]",
  leader:
    "border-rose-500/20 bg-rose-500/[0.07] dark:border-rose-400/25 dark:bg-rose-400/[0.09]",
  nodes:
    "border-indigo-500/20 bg-indigo-500/[0.07] dark:border-indigo-400/25 dark:bg-indigo-400/[0.09]",
  edges:
    "border-fuchsia-500/20 bg-fuchsia-500/[0.07] dark:border-fuchsia-400/25 dark:bg-fuchsia-400/[0.09]",
  labels:
    "border-teal-500/20 bg-teal-500/[0.07] dark:border-teal-400/25 dark:bg-teal-400/[0.09]",
  relationTypes:
    "border-cyan-500/20 bg-cyan-500/[0.07] dark:border-cyan-400/25 dark:bg-cyan-400/[0.09]",
}

type StatCardProps = {
  label: string
  value: string
  hint?: string
  tone: StatCardTone
}

export function StatCard({ label, value, hint, tone }: StatCardProps) {
  return (
    <div
      className={cn(
        "rounded-lg border px-3 py-2.5 shadow-sm backdrop-blur-[1px]",
        toneClass[tone],
      )}
    >
      <p className="text-[0.65rem] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 font-mono text-lg font-semibold tabular-nums leading-snug tracking-tight text-foreground sm:text-xl">
        {value}
      </p>
      {hint ? (
        <p className="mt-1 text-[0.7rem] leading-snug text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}
