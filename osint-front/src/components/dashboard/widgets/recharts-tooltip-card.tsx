/** Tooltip HTML para Recharts: tema claro/escuro (popover) e texto longo quebrando. */
export function RechartsTooltipCard({
  title,
  value,
}: {
  title: string
  value: string
}) {
  return (
    <div
      className="max-w-[min(20rem,calc(100vw-1.5rem))] wrap-anywhere rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md"
      style={{ wordBreak: "break-word" }}
    >
      <p className="font-medium leading-snug">{title}</p>
      <p className="mt-1.5 font-mono tabular-nums text-muted-foreground">
        {value}
      </p>
    </div>
  )
}
