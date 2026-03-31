import { format, startOfYear, endOfYear, subYears } from "date-fns"
import { ptBR } from "date-fns/locale"
import { CalendarIcon } from "lucide-react"
import type { DateRange } from "react-day-picker"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

function parseLocalIsoDate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number)
  return new Date(y, m - 1, d)
}

function toIsoDate(d: Date): string {
  return format(d, "yyyy-MM-dd")
}

export type SecretariasDateRangeProps = {
  from: string
  to: string
  onChange: (from: string, to: string) => void
  className?: string
}

export function SecretariasDateRange({
  from,
  to,
  onChange,
  className,
}: SecretariasDateRangeProps) {
  const selected: DateRange = {
    from: parseLocalIsoDate(from),
    to: parseLocalIsoDate(to),
  }

  const label = `${format(selected.from!, "dd MMM yyyy", { locale: ptBR })} — ${format(selected.to!, "dd MMM yyyy", { locale: ptBR })}`

  const today = new Date()
  const isoToday = toIsoDate(today)

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <div className="flex flex-wrap gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() => {
            const f = new Date(2015, 0, 1)
            onChange(toIsoDate(f), isoToday)
          }}
        >
          Todas
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() => {
            onChange(
              toIsoDate(startOfYear(new Date(2025, 0, 1))),
              toIsoDate(endOfYear(new Date(2025, 0, 1))),
            )
          }}
        >
          2025
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() => {
            onChange(
              toIsoDate(startOfYear(new Date(2026, 0, 1))),
              toIsoDate(endOfYear(new Date(2026, 0, 1))),
            )
          }}
        >
          2026
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() => {
            const end = new Date()
            const start = subYears(end, 1)
            onChange(toIsoDate(start), toIsoDate(end))
          }}
        >
          Últimos 12 meses
        </Button>
      </div>

      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="min-w-[200px] justify-start gap-2 font-mono"
          >
            <CalendarIcon className="size-3.5 opacity-70" />
            <span className="truncate">{label}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="range"
            locale={ptBR}
            numberOfMonths={2}
            defaultMonth={selected.from}
            selected={selected}
            onSelect={(range) => {
              if (range?.from && range?.to) {
                onChange(toIsoDate(range.from), toIsoDate(range.to))
              }
            }}
          />
          <p className="border-t border-border px-3 py-2 text-[0.65rem] text-muted-foreground">
            Selecione início e fim no calendário. O intervalo é aplicado ao
            fechar a seleção.
          </p>
        </PopoverContent>
      </Popover>
    </div>
  )
}
