import { Elysia, NotFoundError, t } from "elysia";
import { paginatedEnvelope } from "../../common/pagination";
import { licitationService } from "./service";
import {
    LicitationResponseModel,
    PaginatedLicitationResponseModel,
    LicitationWithDetailsResponseModel,
    LicitationItemsResponseModel,
} from "./model";
import { toIsoStringOrEmpty } from "../../common/date";

export const licitationController = new Elysia()
    .get(
        "/licitation",
        async ({ query }) => {
            const page =
                query.page != null && query.page > 0
                    ? Math.floor(query.page)
                    : 1;
            const limit =
                query.limit != null && query.limit > 0
                    ? Math.floor(query.limit)
                    : 25;

            const { items, total } = await licitationService.findAll(page, limit);

            const mapped: LicitationResponseModel[] = items.map((licitation) => ({
                id: licitation.id,
                dataAbertura: licitation.dataAbertura ?? "",
                objeto: licitation.objeto ?? "",
                modalidade: licitation.modalidade ?? "",
                nProcesso: licitation.nProcesso ?? "",
                valor: licitation.valor != null ? Number(licitation.valor) : 0,
                situacaoLicitacao: licitation.situacaoLicitacao ?? "",
            }));

            return paginatedEnvelope({
                page,
                limit,
                total,
                items: mapped,
            });
        },
        {
            tags: ["Licitation"],
            response: PaginatedLicitationResponseModel,
            query: t.Object({
                page: t.Optional(t.Numeric()),
                limit: t.Optional(t.Numeric()),
            }),
        },
    )
    .get(
        "/licitation/winner",
        async ({ query }) => {
            const page =
                query.page != null && query.page > 0
                    ? Math.floor(query.page)
                    : 1;
            const limit =
                query.limit != null && query.limit > 0
                    ? Math.floor(query.limit)
                    : 25;

            const { items, total } = await licitationService.findByWinnerCnpj(
                query.cnpj,
                page,
                limit,
            );

            const mapped: LicitationResponseModel[] = items.map((licitation) => ({
                id: licitation.id,
                dataAbertura: licitation.dataAbertura ?? "",
                objeto: licitation.objeto ?? "",
                modalidade: licitation.modalidade ?? "",
                nProcesso: licitation.nProcesso ?? "",
                valor: licitation.valor != null ? Number(licitation.valor) : 0,
                situacaoLicitacao: licitation.situacaoLicitacao ?? "",
            }));

            return paginatedEnvelope({
                page,
                limit,
                total,
                items: mapped,
            });
        },
        {
            tags: ["Licitation"],
            response: PaginatedLicitationResponseModel,
            query: t.Object({
                cnpj: t.String(),
                page: t.Optional(t.Numeric()),
                limit: t.Optional(t.Numeric()),
            }),
        },
    )
    .get(
        "/licitation/search",
        async ({ query }) => {
            const page =
                query.page != null && query.page > 0
                    ? Math.floor(query.page)
                    : 1;
            const limit =
                query.limit != null && query.limit > 0
                    ? Math.floor(query.limit)
                    : 25;

            const { items, total } = await licitationService.searchByObjeto(
                query.q,
                page,
                limit,
            );

            const mapped: LicitationResponseModel[] = items.map((licitation) => ({
                id: licitation.id,
                dataAbertura: licitation.dataAbertura ?? "",
                objeto: licitation.objeto ?? "",
                modalidade: licitation.modalidade ?? "",
                nProcesso: licitation.nProcesso ?? "",
                valor: licitation.valor != null ? Number(licitation.valor) : 0,
                situacaoLicitacao: licitation.situacaoLicitacao ?? "",
            }));

            return paginatedEnvelope({
                page,
                limit,
                total,
                items: mapped,
            });
        },
        {
            tags: ["Licitation"],
            response: PaginatedLicitationResponseModel,
            query: t.Object({
                q: t.String(),
                page: t.Optional(t.Numeric()),
                limit: t.Optional(t.Numeric()),
            }),
        },
    )
    .get(
        "/licitation/:id",
        async ({ params }) => {
            const licitation = await licitationService.findById(params.id);
            if (!licitation) {
                throw new NotFoundError("Not found");
            }
            return {
                id: licitation.id,
                dataAbertura: licitation.dataAbertura ?? "",
                objeto: licitation.objeto ?? "",
                modalidade: licitation.modalidade ?? "",
                nProcesso: licitation.nProcesso ?? "",
                valor: licitation.valor != null ? Number(licitation.valor) : 0,
                situacaoLicitacao: licitation.situacaoLicitacao ?? "",
            };
        },
        {
            response: {
                200: LicitationResponseModel,
                404: t.Object({ message: t.String() }),
            },
            tags: ["Licitation"],
            params: t.Object({
                id: t.Numeric(),
            }),
        },
    )
    .get(
        "/licitation/:id/details",
        async ({ params }) => {
            const licitation = await licitationService.getDetails(params.id);
            if (!licitation) {
                throw new NotFoundError("Not found");
            }
            return {
                id: licitation.id,
                dataAbertura: licitation.dataAbertura ?? "",
                objeto: licitation.objeto ?? "",
                modalidade: licitation.modalidade ?? "",
                nProcesso: licitation.nProcesso ?? "",
                valor: licitation.valor != null ? Number(licitation.valor) : 0,
                situacaoLicitacao: licitation.situacaoLicitacao ?? "",
                detalhes: {
                    licitacaoId: licitation.id,
                    dataAbertura: licitation.dataAbertura ?? "",
                    dataPublicacao: toIsoStringOrEmpty(
                        licitation.detalhes?.dataPublicacao,
                    ),
                    localPublicado: licitation.detalhes?.localPublicado ?? "",
                    localExecucao: licitation.detalhes?.localExecucao ?? "",
                    statusEntrega: licitation.detalhes?.statusEntrega ?? "",
                    situacao: licitation.detalhes?.situacao ?? "",
                    modalidade: licitation.detalhes?.modalidade ?? "",
                    dataHomologacao: toIsoStringOrEmpty(
                        licitation.detalhes?.dataHomologacao,
                    ),
                    publicacaoHomologacao: licitation.detalhes?.publicacaoHomologacao ?? "",
                    valorEstimadoCentavos: licitation.detalhes?.valorEstimadoCentavos != null ? Number(licitation.detalhes?.valorEstimadoCentavos) : 0,
                    valorLicitadoCentavos: licitation.detalhes?.valorLicitadoCentavos != null ? Number(licitation.detalhes?.valorLicitadoCentavos) : 0,
                    valorTotalItensCentavos: licitation.detalhes?.valorTotalItensCentavos != null ? Number(licitation.detalhes?.valorTotalItensCentavos) : 0,
                    rawPayload: licitation.detalhes?.rawPayload ?? {},
                    createdAt: licitation.detalhes?.createdAt?.toISOString() ?? "",
                    updatedAt: licitation.detalhes?.updatedAt?.toISOString() ?? "",
                    fetchErro: licitation.detalhes?.fetchErro ?? "",
                },
            } as LicitationWithDetailsResponseModel;
        },
        {
            response: LicitationWithDetailsResponseModel,
            tags: ["Licitation"],
            params: t.Object({
                id: t.Numeric(),
            }),
        },
    )
    .get(
        "/licitation/:id/items",
        async ({ params }) => {
            const items = await licitationService.getItems(Number(params.id));
            if (!items) {
                throw new NotFoundError("Not found");
            }
            return items.map((item) => ({
                id: item.id,
                licitacaoId: item.licitacaoId,
                objeto: item.objeto ?? "",
                tipo: item.tipo ?? "",
                fonteRecurso: item.fonteRecurso ?? "",
                unidade: item.unidade ?? "",
                qtd: item.qtd ?? "",
                valorItemCentavos:
                    item.valorItemCentavos != null
                        ? Number(item.valorItemCentavos)
                        : 0,
                totalCentavos:
                    item.totalCentavos != null
                        ? Number(item.totalCentavos)
                        : 0,
            }));
        },
        {
            response: t.Array(LicitationItemsResponseModel),
            tags: ["Licitation"],
            params: t.Object({
                id: t.Numeric(),
            }),
        },
    );