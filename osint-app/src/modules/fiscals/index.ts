import { Elysia, t } from "elysia";
import { paginatedEnvelope } from "../../common/pagination";
import { fiscalsService } from "./service";
import { PaginatedFiscalAggregatedResponseModel } from "./model";

export const fiscalsController = new Elysia().get(
    "/fiscals",
    async ({ query }) => {
        const page =
            query.page != null && query.page > 0
                ? Math.floor(query.page)
                : 1;
        const limit =
            query.limit != null && query.limit > 0
                ? Math.floor(query.limit)
                : 25;

        const { items, total } = await fiscalsService.findAllAggregated(
            page,
            limit,
        );

        return paginatedEnvelope({
            page,
            limit,
            total,
            items,
        });
    },
    {
        tags: ["Fiscals"],
        response: PaginatedFiscalAggregatedResponseModel,
        query: t.Object({
            page: t.Optional(t.Numeric()),
            limit: t.Optional(t.Numeric()),
        }),
    },
);
