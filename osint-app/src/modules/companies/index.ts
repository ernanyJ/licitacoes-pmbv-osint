import { Elysia, NotFoundError, t } from "elysia";
import { paginatedEnvelope } from "../../common/pagination";
import { toIsoStringOrEmpty } from "../../common/date";
import { companiesService } from "./service";
import {
    CompanyResponseModel,
    PaginatedCompanyResponseModel,
    CompanyDetailResponseModel,
    CompanyTopByContractsResponseModel,
    CompanyTopByLicitacaoValorResponseModel,
} from "./model";

function mapCompany(row: {
    id: number;
    licitacaoId: number;
    cnpj: string;
    nome: string | null;
}): CompanyResponseModel {
    return {
        id: row.id,
        licitacaoId: row.licitacaoId,
        cnpj: row.cnpj,
        nome: row.nome ?? "",
    };
}

export const companiesController = new Elysia()
    .get(
        "/companies",
        async ({ query }) => {
            const page =
                query.page != null && query.page > 0
                    ? Math.floor(query.page)
                    : 1;
            const limit =
                query.limit != null && query.limit > 0
                    ? Math.floor(query.limit)
                    : 25;

            const { items, total } = await companiesService.findAll(page, limit);

            const mapped: CompanyResponseModel[] = items.map(mapCompany);

            return paginatedEnvelope({
                page,
                limit,
                total,
                items: mapped,
            });
        },
        {
            tags: ["Companies"],
            response: PaginatedCompanyResponseModel,
            query: t.Object({
                page: t.Optional(t.Numeric()),
                limit: t.Optional(t.Numeric()),
            }),
        },
    )
    .get(
        "/companies/top-by-contracts",
        async ({ query }) => {
            const raw =
                query.limit != null && query.limit > 0
                    ? Math.floor(query.limit)
                    : 10;
            const limit = Math.min(100, Math.max(1, raw));

            const items = await companiesService.findTopByContractCount(limit);

            return { items } satisfies CompanyTopByContractsResponseModel;
        },
        {
            tags: ["Companies"],
            response: CompanyTopByContractsResponseModel,
            query: t.Object({
                limit: t.Optional(t.Numeric()),
            }),
        },
    )
    .get(
        "/companies/top-by-licitacao-valor",
        async ({ query }) => {
            const raw =
                query.limit != null && query.limit > 0
                    ? Math.floor(query.limit)
                    : 10;
            const limit = Math.min(100, Math.max(1, raw));

            const items =
                await companiesService.findTopByLicitacaoValor(limit);

            return { items } satisfies CompanyTopByLicitacaoValorResponseModel;
        },
        {
            tags: ["Companies"],
            response: CompanyTopByLicitacaoValorResponseModel,
            query: t.Object({
                limit: t.Optional(t.Numeric()),
            }),
            detail: {
                summary: "Top empresas por valor licitado (grandes licitações)",
                description:
                    "Soma de valor_licitado_centavos em licitacoes_detalhes para licitações com valor estimado ou licitado acima de R$ 50 milhões. Não usa tabela de contratos.",
            },
        },
    )
    .get(
        "/companies/top-by-revenue",
        async ({ query }) => {
            const raw =
                query.limit != null && query.limit > 0
                    ? Math.floor(query.limit)
                    : 10;
            const limit = Math.min(100, Math.max(1, raw));

            const items = await companiesService.findTopByRevenue(limit);

            return { items } satisfies CompanyTopByContractsResponseModel;
        },
        {
            tags: ["Companies"],
            response: CompanyTopByContractsResponseModel,
            query: t.Object({
                limit: t.Optional(t.Numeric()),
            }),
            detail: {
                deprecated: true,
                summary: "Top por receita (contratos) — obsoleto",
                description:
                    "Preferir GET /companies/top-by-licitacao-valor. Este endpoint agrega valores a partir de licitacao_empresa_contratos (deduplicado por vigência).",
            },
        },
    )
    .get(
        "/companies/:id",
        async ({ params }) => {
            const row = await companiesService.findById(params.id);
            if (!row) {
                throw new NotFoundError("Not found");
            }
            return {
                id: row.id,
                licitacaoId: row.licitacaoId,
                cnpj: row.cnpj,
                nome: row.nome ?? "",
                contratos: row.contratos.map((c) => ({
                    id: c.id,
                    licitacaoEmpresaId: c.licitacaoEmpresaId,
                    tipo: c.tipo ?? "",
                    contrato: c.contrato ?? "",
                    assinatura: c.assinatura ?? "",
                    valorCentavos:
                        c.valorCentavos != null ? Number(c.valorCentavos) : 0,
                    vigenciaInicio: toIsoStringOrEmpty(c.vigenciaInicio),
                    vigenciaFim: toIsoStringOrEmpty(c.vigenciaFim),
                })),
            } satisfies CompanyDetailResponseModel;
        },
        {
            response: {
                200: CompanyDetailResponseModel,
                404: t.Object({ message: t.String() }),
            },
            tags: ["Companies"],
            params: t.Object({
                id: t.Numeric(),
            }),
        },
    );
