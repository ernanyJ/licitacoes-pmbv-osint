import type { CompanyTopItem } from "@/lib/api/types"
import { formatBRLFromCentavos, formatCnpj } from "@/lib/format"

type TopCompaniesListProps = {
  title: string
  items: CompanyTopItem[]
  emptyMessage?: string
  /** Altura fixa da lista com rolagem (card mais compacto) */
  scrollable?: boolean
}

export function TopCompaniesList({
  title,
  items,
  emptyMessage = "Nenhum dado.",
  scrollable = false,
}: TopCompaniesListProps) {
  const list = (
    <ul
      className={
        scrollable
          ? "flex flex-col gap-1.5"
          : "flex flex-col gap-2"
      }
    >
      {items.map((row, index) => (
        <li
          key={`${row.cnpj}-${index}`}
          className={
            scrollable
              ? "flex flex-col gap-0.5 border-b border-border/60 py-1.5 last:border-0"
              : "flex flex-col gap-0.5 border-b border-border/60 py-2 last:border-0"
          }
        >
          <span
            className={
              scrollable
                ? "text-xs font-medium leading-snug"
                : "text-sm font-medium leading-snug"
            }
          >
            {row.nome || formatCnpj(row.cnpj)}
          </span>
          {row.nome ? (
            <span
              className={
                scrollable
                  ? "font-mono text-[0.65rem] text-muted-foreground"
                  : "font-mono text-xs text-muted-foreground"
              }
            >
              {formatCnpj(row.cnpj)}
            </span>
          ) : null}
          <span
            className={
              scrollable
                ? "text-[0.65rem] text-muted-foreground"
                : "text-xs text-muted-foreground"
            }
          >
            {row.totalContratos} contratos ·{" "}
            {formatBRLFromCentavos(row.totalValorCentavos)} (total estimado)
          </span>
        </li>
      ))}
    </ul>
  )

  return (
    <div
      className={
        scrollable
          ? "flex min-h-0 flex-col rounded-lg border border-border bg-card p-4 shadow-sm lg:h-full max-lg:max-h-[min(70vh,380px)]"
          : "rounded-lg border border-border bg-card p-4 shadow-sm"
      }
    >
      <h3
        className={
          scrollable
            ? "mb-4 shrink-0 text-sm font-medium"
            : "mb-3 text-sm font-medium"
        }
      >
        {title}
      </h3>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyMessage}</p>
      ) : scrollable ? (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-0.5 [scrollbar-gutter:stable]">
          {list}
        </div>
      ) : (
        list
      )}
    </div>
  )
}
