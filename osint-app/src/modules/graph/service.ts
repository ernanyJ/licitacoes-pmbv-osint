import type {
    DetalhesEmpresa,
    Licitacao,
    LicitacaoDetalhe,
    Socio,
} from "../../../generated/prisma/client";
import { normalizeCnpjDigits } from "../../common/cnpj";
import { prisma } from "../../config/prisma";
import { getNeo4jDriver } from "../../config/neo4j";

const BATCH_SIZE = 50;

function logGraph(message: string): void {
    const ts = new Date().toISOString();
    console.log(`[graph ${ts}] ${message}`);
}

export function neo4jCount(value: unknown): number {
    if (value === null || value === undefined) return 0;
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "object" && value !== null && "toNumber" in value) {
        const n = (value as { toNumber: () => number }).toNumber();
        return Number.isFinite(n) ? n : 0;
    }
    return 0;
}

type LicitacaoWithGraph = Licitacao & {
    detalhes: LicitacaoDetalhe | null;
    empresasVencedoras: Array<{
        id: number;
        licitacaoId: number;
        cnpj: string;
        nome: string | null;
        contratos: Array<{
            id: number;
            licitacaoEmpresaId: number;
            tipo: string | null;
            contrato: string | null;
            assinatura: string | null;
            valorCentavos: bigint | null;
            vigenciaInicio: Date | null;
            vigenciaFim: Date | null;
        }>;
        detalhesEmpresa: DetalhesEmpresa | null;
        socios: Socio[];
    }>;
    unidadesGestoras: Array<{
        id: number;
        licitacaoId: number;
        ordem: string | null;
        sigla: string | null;
        nome: string | null;
    }>;
    fiscais: Array<{
        id: number;
        licitacaoId: number;
        matricula: string | null;
        nome: string | null;
        fiscalTipo: string | null;
        nPortaria: string | null;
        diarioOficial: string | null;
    }>;
    itens: Array<{
        id: number;
        licitacaoId: number;
        objeto: string | null;
        tipo: string | null;
        fonteRecurso: string | null;
        unidade: string | null;
        qtd: string | null;
        valorItemCentavos: bigint | null;
        totalCentavos: bigint | null;
    }>;
};

function graphScalar(v: bigint | number | null | undefined): number | string | null {
    if (v === null || v === undefined) return null;
    if (typeof v === "bigint") {
        if (v > BigInt(Number.MAX_SAFE_INTEGER) || v < BigInt(Number.MIN_SAFE_INTEGER)) {
            return v.toString();
        }
        return Number(v);
    }
    return v;
}

function dateToIso(d: Date | null | undefined): string | null {
    if (!d) return null;
    return d.toISOString().slice(0, 10);
}

function pruneNulls(record: Record<string, unknown>): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(record)) {
        if (v !== null && v !== undefined) out[k] = v;
    }
    return out;
}

function licitacaoProps(lic: LicitacaoWithGraph): Record<string, unknown> {
    const d = lic.detalhes;
    const base: Record<string, unknown> = {
        dataAbertura: lic.dataAbertura,
        objeto: lic.objeto,
        modalidade: lic.modalidade,
        nProcesso: lic.nProcesso,
        valor: graphScalar(lic.valor),
        situacaoLicitacao: lic.situacaoLicitacao,
    };
    if (d) {
        Object.assign(base, {
            det_dataAbertura: dateToIso(d.dataAbertura),
            det_dataPublicacao: dateToIso(d.dataPublicacao),
            det_localPublicado: d.localPublicado,
            det_localExecucao: d.localExecucao,
            det_statusEntrega: d.statusEntrega,
            det_situacao: d.situacao,
            det_modalidade: d.modalidade,
            det_dataHomologacao: dateToIso(d.dataHomologacao),
            det_publicacaoHomologacao: d.publicacaoHomologacao,
            det_valorEstimadoCentavos: graphScalar(d.valorEstimadoCentavos),
            det_valorLicitadoCentavos: graphScalar(d.valorLicitadoCentavos),
            det_valorTotalItensCentavos: graphScalar(d.valorTotalItensCentavos),
            det_fetchErro: d.fetchErro,
        });
    }
    return pruneNulls(base);
}

function ugMergeKey(sigla: string | null | undefined, rowId: number): string {
    const s = sigla?.trim() ?? "";
    if (s.length > 0) return `sigla:${s}`;
    return `ug:row:${rowId}`;
}

function fiscalMergeKey(matricula: string | null | undefined, rowId: number): string {
    const digits = matricula?.replace(/\D/g, "") ?? "";
    if (digits.length > 0) return `mat:${digits}`;
    return `fiscal:row:${rowId}`;
}

function socioMergeKey(nome: string | null | undefined, documento: string | null | undefined, rowId: number): string {
    const raw = nome?.trim() ?? "";
    const nomeNorm = raw.replace(/\s+/g, " ").toLowerCase();
    const docDigits = documento?.replace(/\D/g, "") ?? "";
    if (nomeNorm.length > 0 && docDigits.length > 0) {
        return `nd:${nomeNorm}|${docDigits}`;
    }
    return `socio:row:${rowId}`;
}

function empresaDetalhesProps(d: DetalhesEmpresa | null | undefined): Record<string, unknown> {
    if (!d) return {};
    return pruneNulls({
        det_ano: d.ano,
        det_mes: d.mes,
        det_data: dateToIso(d.data),
        det_cnpjBasico: d.cnpjBasico,
        det_razaoSocial: d.razaoSocial,
        det_naturezaJuridica: d.naturezaJuridica,
        det_qualificacaoResponsavel: d.qualificacaoResponsavel,
        det_capitalSocial: d.capitalSocial != null ? d.capitalSocial.toString() : null,
        det_porte: d.porte,
        det_enteFederativo: d.enteFederativo,
    });
}

function socioNodeProps(s: Socio, socioKey: string): Record<string, unknown> {
    return pruneNulls({
        socioKey,
        ano: s.ano,
        mes: s.mes,
        data: dateToIso(s.data),
        cnpjBasico: s.cnpjBasico,
        tipo: s.tipo,
        nome: s.nome,
        documento: s.documento,
        qualificacao: s.qualificacao,
        dataEntradaSociedade: dateToIso(s.dataEntradaSociedade),
        idPais: s.idPais,
        cpfRepresentanteLegal: s.cpfRepresentanteLegal,
        nomeRepresentanteLegal: s.nomeRepresentanteLegal,
        qualificacaoRepresentanteLegal: s.qualificacaoRepresentanteLegal,
        faixaEtaria: s.faixaEtaria,
        sourceRowId: s.id,
    });
}

async function writeBatch(rows: LicitacaoWithGraph[], batchLabel: string): Promise<void> {
    const driver = getNeo4jDriver();
    const session = driver.session();
    const t0 = performance.now();
    logGraph(`${batchLabel}: gravando ${rows.length} licitação(ões) no Neo4j (transação única)...`);
    try {
        await session.executeWrite(async (tx) => {
            for (const lic of rows) {
                await tx.run(
                    `MERGE (l:Licitacao { id: $id })
                     SET l += $props`,
                    { id: lic.id, props: licitacaoProps(lic) }
                );

                for (const emp of lic.empresasVencedoras) {
                    const cnpj = normalizeCnpjDigits(emp.cnpj);
                    if (!cnpj) continue;

                    const det = empresaDetalhesProps(emp.detalhesEmpresa);
                    const detRazao = emp.detalhesEmpresa?.razaoSocial ?? null;

                    await tx.run(
                        `MERGE (e:Empresa { cnpj: $cnpj })
                         SET e.nome = coalesce($nome, $detRazaoSocial, e.nome)
                         SET e += $empDetProps
                         WITH e
                         MATCH (l:Licitacao { id: $licitacaoId })
                         MERGE (e)-[r:GANHOU]->(l)
                         SET r.licitacaoEmpresaId = $empresaRowId`,
                        {
                            cnpj,
                            nome: emp.nome,
                            detRazaoSocial: detRazao,
                            empDetProps: det,
                            licitacaoId: lic.id,
                            empresaRowId: emp.id,
                        }
                    );

                    for (const soc of emp.socios) {
                        const socioKey = socioMergeKey(soc.nome, soc.documento, soc.id);
                        await tx.run(
                            `MERGE (s:Socio { socioKey: $socioKey })
                             SET s += $sProps
                             WITH s
                             MATCH (e:Empresa { cnpj: $cnpj })
                             MERGE (s)-[r:SOCIO_DE]->(e)
                             SET r.licitacaoEmpresaId = $licitacaoEmpresaId`,
                            {
                                socioKey,
                                sProps: socioNodeProps(soc, socioKey),
                                cnpj,
                                licitacaoEmpresaId: soc.licitacaoEmpresaId,
                            }
                        );
                    }

                    for (const ct of emp.contratos) {
                        await tx.run(
                            `MERGE (c:Contrato { id: $contratoId })
                             SET c += $cProps
                             WITH c
                             MATCH (l:Licitacao { id: $licitacaoId })
                             MERGE (l)-[:GEROU]->(c)`,
                            {
                                contratoId: ct.id,
                                licitacaoId: lic.id,
                                cProps: pruneNulls({
                                    tipo: ct.tipo,
                                    contrato: ct.contrato,
                                    assinatura: ct.assinatura,
                                    valorCentavos: graphScalar(ct.valorCentavos),
                                    vigenciaInicio: dateToIso(ct.vigenciaInicio),
                                    vigenciaFim: dateToIso(ct.vigenciaFim),
                                    licitacaoEmpresaId: ct.licitacaoEmpresaId,
                                }),
                            }
                        );
                    }
                }

                for (const ug of lic.unidadesGestoras) {
                    const ugKey = ugMergeKey(ug.sigla, ug.id);
                    await tx.run(
                        `MERGE (u:UnidadeGestora { ugKey: $ugKey })
                         SET u.nome = coalesce($nome, u.nome),
                             u.sigla = coalesce($sigla, u.sigla),
                             u.sourceRowId = $sourceRowId
                         WITH u
                         MATCH (l:Licitacao { id: $licitacaoId })
                         MERGE (u)-[g:GESTIONA]->(l)
                         SET g.ordem = $ordem`,
                        {
                            ugKey,
                            nome: ug.nome,
                            sigla: ug.sigla,
                            sourceRowId: ug.id,
                            licitacaoId: lic.id,
                            ordem: ug.ordem,
                        }
                    );
                }

                for (const f of lic.fiscais) {
                    const fKey = fiscalMergeKey(f.matricula, f.id);
                    await tx.run(
                        `MERGE (x:Fiscal { fKey: $fKey })
                         SET x.nome = coalesce($nome, x.nome),
                             x.matricula = coalesce($matricula, x.matricula),
                             x.fiscalTipo = coalesce($fiscalTipo, x.fiscalTipo),
                             x.nPortaria = coalesce($nPortaria, x.nPortaria),
                             x.diarioOficial = coalesce($diarioOficial, x.diarioOficial),
                             x.sourceRowId = $sourceRowId
                         WITH x
                         MATCH (l:Licitacao { id: $licitacaoId })
                         MERGE (x)-[r:FISCALIZA]->(l)
                         SET r.fiscalRowId = $fiscalRowId`,
                        {
                            fKey,
                            nome: f.nome,
                            matricula: f.matricula,
                            fiscalTipo: f.fiscalTipo,
                            nPortaria: f.nPortaria,
                            diarioOficial: f.diarioOficial,
                            sourceRowId: f.id,
                            licitacaoId: lic.id,
                            fiscalRowId: f.id,
                        }
                    );
                }

                for (const it of lic.itens) {
                    await tx.run(
                        `MERGE (i:Item { id: $itemId })
                         SET i += $iProps
                         WITH i
                         MATCH (l:Licitacao { id: $licitacaoId })
                         MERGE (l)-[:TEM]->(i)`,
                        {
                            itemId: it.id,
                            licitacaoId: lic.id,
                            iProps: pruneNulls({
                                objeto: it.objeto,
                                tipo: it.tipo,
                                fonteRecurso: it.fonteRecurso,
                                unidade: it.unidade,
                                qtd: it.qtd,
                                valorItemCentavos: graphScalar(it.valorItemCentavos),
                                totalCentavos: graphScalar(it.totalCentavos),
                            }),
                        }
                    );
                }
            }
        });
        const ms = Math.round(performance.now() - t0);
        logGraph(`${batchLabel}: Neo4j OK em ${ms}ms.`);
    } finally {
        await session.close();
    }
}

export const graphSyncService = {
    syncFromPostgres: async (): Promise<{ processed: number }> => {
        logGraph(`Iniciando sincronização PostgreSQL → Neo4j (lotes de até ${BATCH_SIZE} licitações).`);
        const tAll = performance.now();
        let lastId = 0;
        let processed = 0;
        let batchIndex = 0;

        const totalLicitacoes = await prisma.licitacao.count();
        logGraph(`Total de licitações no PostgreSQL: ${totalLicitacoes}.`);

        for (;;) {
            batchIndex += 1;
            logGraph(`Lote #${batchIndex}: buscando licitações com id > ${lastId}...`);

            const rows = await prisma.licitacao.findMany({
                where: { id: { gt: lastId } },
                orderBy: { id: "asc" },
                take: BATCH_SIZE,
                include: {
                    detalhes: true,
                    empresasVencedoras: {
                        include: { contratos: true, detalhesEmpresa: true, socios: true },
                    },
                    unidadesGestoras: true,
                    fiscais: true,
                    itens: true,
                },
            });

            if (rows.length === 0) {
                logGraph(`Lote #${batchIndex}: nenhum registro; fim da leitura.`);
                break;
            }

            const first = rows[0]!.id;
            const last = rows[rows.length - 1]!.id;
            const counts = summarizeBatch(rows as LicitacaoWithGraph[]);
            logGraph(
                `Lote #${batchIndex}: ${rows.length} licitações (ids ${first}–${last}). ` +
                    `Agregados: ${counts.empresas} empresas vencedoras (${counts.empresasComDetalhes} com detalhes), ` +
                    `${counts.contratos} contratos, ${counts.socios} sócios, ` +
                    `${counts.unidades} UGs, ${counts.fiscais} fiscais, ${counts.itens} itens.`
            );

            await writeBatch(rows as LicitacaoWithGraph[], `Lote #${batchIndex}`);
            lastId = last;
            processed += rows.length;

            const pct =
                totalLicitacoes > 0 ? ((processed / totalLicitacoes) * 100).toFixed(1) : "100.0";
            logGraph(`Progresso: ${processed}/${totalLicitacoes} licitações (${pct}%).`);
        }

        const totalMs = Math.round(performance.now() - tAll);
        logGraph(`Sincronização concluída: ${processed} licitação(ões) em ${totalMs}ms.`);
        return { processed };
    },

    clearGraphDatabase: async (): Promise<{ nodesRemoved: number; relationshipsRemoved: number }> => {
        logGraph("Iniciando limpeza do grafo no Neo4j...");
        const driver = getNeo4jDriver();
        const session = driver.session();
        try {
            logGraph("Contando nós e arestas...");
            const nodesRes = await session.run("MATCH (n) RETURN count(n) AS c");
            const relsRes = await session.run("MATCH ()-[r]->() RETURN count(r) AS c");
            const nodeCount = neo4jCount(nodesRes.records[0]?.get("c"));
            const relCount = neo4jCount(relsRes.records[0]?.get("c"));
            logGraph(`Antes: ${nodeCount} nós, ${relCount} arestas.`);

            if (nodeCount === 0) {
                logGraph("Nada a remover; grafo já vazio.");
                return { nodesRemoved: 0, relationshipsRemoved: 0 };
            }

            logGraph("Executando MATCH (n) DETACH DELETE n...");
            const t0 = performance.now();
            await session.executeWrite((tx) => tx.run("MATCH (n) DETACH DELETE n"));
            const ms = Math.round(performance.now() - t0);
            logGraph(`Limpeza concluída em ${ms}ms (${nodeCount} nós removidos, ${relCount} arestas).`);
            return { nodesRemoved: nodeCount, relationshipsRemoved: relCount };
        } finally {
            await session.close();
        }
    },
};

function summarizeBatch(rows: LicitacaoWithGraph[]): {
    empresas: number;
    empresasComDetalhes: number;
    contratos: number;
    socios: number;
    unidades: number;
    fiscais: number;
    itens: number;
} {
    let empresas = 0;
    let empresasComDetalhes = 0;
    let contratos = 0;
    let socios = 0;
    let unidades = 0;
    let fiscais = 0;
    let itens = 0;
    for (const lic of rows) {
        empresas += lic.empresasVencedoras.length;
        for (const e of lic.empresasVencedoras) {
            contratos += e.contratos.length;
            socios += e.socios.length;
            if (e.detalhesEmpresa) empresasComDetalhes += 1;
        }
        unidades += lic.unidadesGestoras.length;
        fiscais += lic.fiscais.length;
        itens += lic.itens.length;
    }
    return { empresas, empresasComDetalhes, contratos, socios, unidades, fiscais, itens };
}
