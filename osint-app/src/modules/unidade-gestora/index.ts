import { Elysia, t } from "elysia";
import {
    TimeseriesGranularityModel,
    UnidadeGestoraTimeseriesResponseModel,
} from "./model";
import { unidadeGestoraService } from "./service";
import { resolveTimeseriesQuery } from "./timeseries-query";
import {
    filenameForTimeseriesExport,
    timeseriesPointsToCsv,
} from "./timeseries-export";

export const unidadeGestoraController = new Elysia()
    .get(
        "/unidade-gestora/timeseries/export",
        async ({ query, set }) => {
            const fmt = query.format;
            if (fmt != null && fmt !== "csv" && fmt !== "json") {
                set.status = 400;
                return { error: "format must be csv or json" };
            }
            const format = fmt === "json" ? "json" : "csv";

            const resolved = resolveTimeseriesQuery(query);
            if (!resolved.ok) {
                set.status = 400;
                return { error: resolved.error };
            }
            const { value } = resolved;
            const items = await unidadeGestoraService.getTimeseries(value);
            const payload = {
                granularity: value.granularity,
                from: value.from,
                to: value.to,
                items,
            } satisfies UnidadeGestoraTimeseriesResponseModel;

            const filename = filenameForTimeseriesExport(
                format,
                value.from,
                value.to,
            );

            if (format === "json") {
                const body = JSON.stringify(payload, null, 2);
                return new Response(body, {
                    headers: {
                        "Content-Type": "application/json; charset=utf-8",
                        "Content-Disposition": `attachment; filename="${filename}"`,
                    },
                });
            }

            const body = timeseriesPointsToCsv(items);
            return new Response(body, {
                headers: {
                    "Content-Type": "text/csv; charset=utf-8",
                    "Content-Disposition": `attachment; filename="${filename}"`,
                },
            });
        },
        {
            tags: ["UnidadeGestora"],
            response: {
                200: t.Any(),
                400: t.Object({ error: t.String() }),
            },
            query: t.Object({
                from: t.Optional(t.String()),
                to: t.Optional(t.String()),
                granularity: t.Optional(TimeseriesGranularityModel),
                unidadeGestoraId: t.Optional(t.Numeric()),
                format: t.Optional(
                    t.Union([t.Literal("csv"), t.Literal("json")]),
                ),
            }),
        },
    )
    .get(
        "/unidade-gestora/timeseries",
        async ({ query, set }) => {
            const resolved = resolveTimeseriesQuery(query);
            if (!resolved.ok) {
                set.status = 400;
                return { error: resolved.error };
            }
            const { value } = resolved;
            const items = await unidadeGestoraService.getTimeseries(value);

            return {
                granularity: value.granularity,
                from: value.from,
                to: value.to,
                items,
            } satisfies UnidadeGestoraTimeseriesResponseModel;
        },
        {
            tags: ["UnidadeGestora"],
            response: {
                200: UnidadeGestoraTimeseriesResponseModel,
                400: t.Object({ error: t.String() }),
            },
            query: t.Object({
                from: t.Optional(t.String()),
                to: t.Optional(t.String()),
                granularity: t.Optional(TimeseriesGranularityModel),
                unidadeGestoraId: t.Optional(t.Numeric()),
            }),
        },
    );
