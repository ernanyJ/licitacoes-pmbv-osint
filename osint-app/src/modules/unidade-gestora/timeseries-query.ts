import type { TimeseriesGranularityModel } from "./model";

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function isValidIsoDate(s: string): boolean {
    if (!ISO_DATE.test(s)) return false;
    const d = new Date(`${s}T00:00:00.000Z`);
    return !Number.isNaN(d.getTime());
}

function defaultDateRange(): { from: string; to: string } {
    const to = new Date();
    const toStr = to.toISOString().slice(0, 10);
    const from = new Date(to);
    from.setUTCFullYear(from.getUTCFullYear() - 1);
    const fromStr = from.toISOString().slice(0, 10);
    return { from: fromStr, to: toStr };
}

export type ResolvedTimeseriesQuery = {
    from: string;
    to: string;
    granularity: TimeseriesGranularityModel;
    unidadeGestoraId?: number;
};

type TimeseriesQueryInput = {
    from?: string;
    to?: string;
    granularity?: string;
    unidadeGestoraId?: number | string;
};

export function resolveTimeseriesQuery(
    query: TimeseriesQueryInput,
): { ok: true; value: ResolvedTimeseriesQuery } | { ok: false; error: string } {
    const g = query.granularity;
    if (
        g != null &&
        g !== "day" &&
        g !== "month" &&
        g !== "year"
    ) {
        return { ok: false, error: "granularity must be day, month, or year" };
    }
    const granularity = g ?? "month";

    let fromStr = query.from?.trim() ?? "";
    let toStr = query.to?.trim() ?? "";

    if (!fromStr && !toStr) {
        const d = defaultDateRange();
        fromStr = d.from;
        toStr = d.to;
    } else if (fromStr && !toStr) {
        toStr = new Date().toISOString().slice(0, 10);
    } else if (!fromStr && toStr) {
        const toDate = new Date(`${toStr}T00:00:00.000Z`);
        const from = new Date(toDate);
        from.setUTCFullYear(from.getUTCFullYear() - 1);
        fromStr = from.toISOString().slice(0, 10);
    }

    if (!isValidIsoDate(fromStr) || !isValidIsoDate(toStr)) {
        return {
            ok: false,
            error: "from and to must be ISO dates (YYYY-MM-DD)",
        };
    }

    if (fromStr > toStr) {
        return { ok: false, error: "from must be on or before to" };
    }

    let unidadeGestoraId: number | undefined;
    if (query.unidadeGestoraId != null) {
        const n = Number(query.unidadeGestoraId);
        if (!Number.isFinite(n) || n <= 0 || !Number.isInteger(n)) {
            return {
                ok: false,
                error: "unidadeGestoraId must be a positive integer",
            };
        }
        unidadeGestoraId = n;
    }

    return {
        ok: true,
        value: {
            from: fromStr,
            to: toStr,
            granularity,
            unidadeGestoraId,
        },
    };
}
