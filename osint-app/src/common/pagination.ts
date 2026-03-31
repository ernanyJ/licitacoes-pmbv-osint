import { t } from "elysia";
import type { TSchema } from "@sinclair/typebox";

/** Schema da resposta paginada: mesmo envelope para qualquer recurso. */
export const paginatedResponseSchema = <T extends TSchema>(itemSchema: T) =>
    t.Object({
        page: t.Object({
            number: t.Number(),
            limit: t.Number(),
            total: t.Number(),
            totalPages: t.Number(),
            items: t.Array(itemSchema),
        }),
    });

export type PaginatedEnvelope<T> = {
    page: {
        number: number;
        limit: number;
        total: number;
        totalPages: number;
        items: T[];
    };
};

/** Monta o JSON no formato acima (totalPages derivado de total/limit). */
export function paginatedEnvelope<T>(params: {
    page: number;
    limit: number;
    total: number;
    items: T[];
}): PaginatedEnvelope<T> {
    const totalPages =
        params.limit > 0 ? Math.ceil(params.total / params.limit) : 0;
    return {
        page: {
            number: params.page,
            limit: params.limit,
            total: params.total,
            totalPages,
            items: params.items,
        },
    };
}
