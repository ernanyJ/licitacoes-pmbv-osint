import type { UnidadeGestoraTimeseriesPointModel } from "./model";

function escapeCsvCell(value: string): string {
    if (/[",\r\n]/.test(value)) {
        return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
}

const CSV_HEADER = [
    "period",
    "unidadeGestoraId",
    "sigla",
    "nome",
    "valorGastoCentavos",
    "licitacoesAbertas",
    "contratosNoPeriodo",
] as const;

export function timeseriesPointsToCsv(
    items: UnidadeGestoraTimeseriesPointModel[],
): string {
    const lines: string[] = [CSV_HEADER.join(",")];
    for (const r of items) {
        lines.push(
            [
                escapeCsvCell(r.period),
                String(r.unidadeGestoraId),
                escapeCsvCell(r.sigla),
                escapeCsvCell(r.nome),
                String(r.valorGastoCentavos),
                String(r.licitacoesAbertas),
                String(r.contratosNoPeriodo),
            ].join(","),
        );
    }
    return "\uFEFF" + lines.join("\r\n");
}

export function filenameForTimeseriesExport(
    format: "csv" | "json",
    from: string,
    to: string,
): string {
    const safe = `${from}_${to}`.replace(/[^0-9A-Za-z._-]/g, "-");
    return `unidade-gestora-timeseries-${safe}.${format}`;
}
