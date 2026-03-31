import type { Integer, Node } from "neo4j-driver";
import neo4j from "neo4j-driver";
import { getNeo4jDriver } from "../../config/neo4j";
import { normalizeCnpjDigits } from "../../common/cnpj";
import { neo4jCount } from "./service";

/** Neo4j rejects float parameters for LIMIT and integer properties (e.g. 8.0). */
function neo4jInteger(n: number): Integer {
    return neo4j.int(Math.trunc(Number(n)));
}

export type GraphNodeDto = {
    id: string;
    labels: string[];
    title: string;
    properties: Record<string, unknown>;
};

export type GraphEdgeDto = {
    sourceId: string;
    targetId: string;
    type: string;
};

export type GraphStatsDto = {
    totalNodes: number;
    totalRelationships: number;
    nodesByLabel: Array<{ label: string; count: number }>;
    relationshipsByType: Array<{ type: string; count: number }>;
};

export type InsightRowEmpresa = { cnpj: string; nome: string | null; ganhos: number };
export type InsightRowSocio = { socioKey: string; nome: string | null; empresasDistintas: number };
export type InsightRowUg = { ugKey: string; sigla: string | null; nome: string | null; gestoes: number };
export type InsightRowFiscal = { fKey: string; nome: string | null; matricula: string | null; fiscalizacoes: number };

export type GraphInsightsDto = {
    topEmpresasPorGanhos: InsightRowEmpresa[];
    topSociosPorEmpresas: InsightRowSocio[];
    topUnidadesGestoras: InsightRowUg[];
    topFiscais: InsightRowFiscal[];
};

export type GraphSubgraphDto = {
    nodes: GraphNodeDto[];
    edges: GraphEdgeDto[];
};

function serializeNeo4jScalar(v: unknown): unknown {
    if (v === null || v === undefined) return null;
    if (typeof v === "bigint") return v.toString();
    if (neo4j.isInt(v as Integer)) {
        const n = (v as Integer).toNumber();
        return Number.isSafeInteger(n) ? n : (v as Integer).toString();
    }
    if (typeof v === "number" || typeof v === "boolean" || typeof v === "string") return v;
    if (v instanceof Date) return v.toISOString();
    return String(v);
}

function serializeProperties(props: Record<string, unknown>): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(props)) {
        out[k] = serializeNeo4jScalar(val);
    }
    return out;
}

export function stableIdFromNeo4jNode(node: Node): string | null {
    const labels = node.labels;
    const p = node.properties as Record<string, unknown>;
    if (labels.includes("Empresa") && p.cnpj != null) return `empresa:${String(p.cnpj)}`;
    if (labels.includes("Licitacao") && p.id != null) return `licitacao:${serializeNeo4jScalar(p.id)}`;
    if (labels.includes("Socio") && p.socioKey != null) return `socio:${String(p.socioKey)}`;
    if (labels.includes("Contrato") && p.id != null) return `contrato:${serializeNeo4jScalar(p.id)}`;
    if (labels.includes("UnidadeGestora") && p.ugKey != null) return `ug:${String(p.ugKey)}`;
    if (labels.includes("Fiscal") && p.fKey != null) return `fiscal:${String(p.fKey)}`;
    if (labels.includes("Item") && p.id != null) return `item:${serializeNeo4jScalar(p.id)}`;
    return null;
}

function titleFromNode(node: Node): string {
    const p = node.properties as Record<string, unknown>;
    const labels = node.labels;
    if (labels.includes("Empresa")) return String(p.nome ?? p.det_razaoSocial ?? p.cnpj ?? "Empresa");
    if (labels.includes("Licitacao")) return String(p.objeto ?? p.nProcesso ?? `Licitação ${p.id ?? ""}`);
    if (labels.includes("Socio")) return String(p.nome ?? p.socioKey ?? "Sócio");
    if (labels.includes("Contrato")) return String(p.contrato ?? p.tipo ?? `Contrato ${p.id ?? ""}`);
    if (labels.includes("UnidadeGestora")) return String(p.sigla ?? p.nome ?? p.ugKey ?? "UG");
    if (labels.includes("Fiscal")) return String(p.nome ?? p.matricula ?? p.fKey ?? "Fiscal");
    if (labels.includes("Item")) return String(p.objeto ?? `Item ${p.id ?? ""}`);
    return labels[0] ?? "Nó";
}

function toGraphNodeDto(node: Node): GraphNodeDto | null {
    const id = stableIdFromNeo4jNode(node);
    if (!id) return null;
    return {
        id,
        labels: [...node.labels],
        title: titleFromNode(node),
        properties: serializeProperties(node.properties as Record<string, unknown>),
    };
}

function addNode(map: Map<string, GraphNodeDto>, node: Node, maxNodes: number): string | null {
    const dto = toGraphNodeDto(node);
    if (!dto) return null;
    if (map.size >= maxNodes && !map.has(dto.id)) return null;
    map.set(dto.id, dto);
    return dto.id;
}

function addEdge(
    edges: GraphEdgeDto[],
    seen: Set<string>,
    a: string,
    b: string,
    type: string,
): void {
    const key = `${a}|${type}|${b}`;
    if (seen.has(key)) return;
    seen.add(key);
    edges.push({ sourceId: a, targetId: b, type });
}

export type SocioSearchRowDto = {
    socioKey: string;
    nome: string | null;
    documento: string | null;
    qualificacao: string | null;
    empresasDistintas: number;
};

export const graphQueryService = {
    /**
     * Busca nós :Socio por nome, documento ou trecho do socioKey (Neo4j CONTAINS).
     * Query vazia ou com menos de 2 caracteres retorna lista vazia.
     */
    async searchSocios(q: string, limit: number): Promise<SocioSearchRowDto[]> {
        const trimmed = q.trim();
        if (trimmed.length < 2) return [];
        const lim = Math.min(50, Math.max(1, Math.floor(limit)));
        const driver = getNeo4jDriver();
        const session = driver.session({ defaultAccessMode: neo4j.session.READ });
        try {
            const res = await session.run(
                `
                MATCH (s:Socio)
                WHERE toLower(coalesce(s.nome, '')) CONTAINS toLower($q)
                   OR toLower(coalesce(s.documento, '')) CONTAINS toLower($q)
                   OR toLower(s.socioKey) CONTAINS toLower($q)
                OPTIONAL MATCH (s)-[:SOCIO_DE]->(e:Empresa)
                WITH s, count(DISTINCT e) AS empresas
                RETURN s.socioKey AS socioKey, s.nome AS nome, s.documento AS documento,
                       s.qualificacao AS qualificacao, empresas AS empresasDistintas
                ORDER BY empresasDistintas DESC, nome ASC, socioKey ASC
                LIMIT $lim
                `,
                { q: trimmed, lim: neo4jInteger(lim) },
            );
            return res.records.map((rec) => ({
                socioKey: String(rec.get("socioKey") ?? ""),
                nome: rec.get("nome") != null ? String(rec.get("nome")) : null,
                documento: rec.get("documento") != null ? String(rec.get("documento")) : null,
                qualificacao: rec.get("qualificacao") != null ? String(rec.get("qualificacao")) : null,
                empresasDistintas: neo4jCount(rec.get("empresasDistintas")),
            }));
        } finally {
            await session.close();
        }
    },

    async getStats(): Promise<GraphStatsDto> {
        const driver = getNeo4jDriver();
        const session = driver.session({ defaultAccessMode: neo4j.session.READ });
        try {
            const totalRes = await session.run(`MATCH (n) RETURN count(n) AS c`);
            const totalNodes = neo4jCount(totalRes.records[0]?.get("c"));

            const nodesByLabelRes = await session.run(`
                MATCH (n)
                UNWIND labels(n) AS lb
                RETURN lb AS label, count(*) AS c
                ORDER BY label
            `);
            const nodesByLabel = nodesByLabelRes.records.map((rec) => ({
                label: String(rec.get("label")),
                count: neo4jCount(rec.get("c")),
            }));

            const relRes = await session.run(`
                MATCH ()-[r]->()
                RETURN type(r) AS relType, count(*) AS c
                ORDER BY relType
            `);
            const relationshipsByType = relRes.records.map((rec) => ({
                type: String(rec.get("relType")),
                count: neo4jCount(rec.get("c")),
            }));
            const totalRelationships = relationshipsByType.reduce((s, x) => s + x.count, 0);

            return {
                totalNodes,
                totalRelationships,
                nodesByLabel,
                relationshipsByType,
            };
        } finally {
            await session.close();
        }
    },

    async getInsights(limit: number): Promise<GraphInsightsDto> {
        const lim = Math.min(100, Math.max(1, Math.floor(limit)));
        const driver = getNeo4jDriver();
        const session = driver.session({ defaultAccessMode: neo4j.session.READ });
        try {
            // Neo4j: one query at a time per session (no Promise.all on same session).
            const empresas = await session.run(
                `
                MATCH (e:Empresa)-[g:GANHOU]->(:Licitacao)
                RETURN e.cnpj AS cnpj, e.nome AS nome, count(g) AS ganhos
                ORDER BY ganhos DESC
                LIMIT $lim
                `,
                { lim: neo4jInteger(lim) },
            );
            const socios = await session.run(
                `
                MATCH (s:Socio)-[:SOCIO_DE]->(e:Empresa)
                RETURN s.socioKey AS socioKey, s.nome AS nome, count(DISTINCT e) AS empresasDistintas
                ORDER BY empresasDistintas DESC
                LIMIT $lim
                `,
                { lim: neo4jInteger(lim) },
            );
            const ugs = await session.run(
                `
                MATCH (u:UnidadeGestora)-[g:GESTIONA]->(:Licitacao)
                RETURN u.ugKey AS ugKey, u.sigla AS sigla, u.nome AS nome, count(g) AS gestoes
                ORDER BY gestoes DESC
                LIMIT $lim
                `,
                { lim: neo4jInteger(lim) },
            );
            const fiscais = await session.run(
                `
                MATCH (f:Fiscal)-[r:FISCALIZA]->(:Licitacao)
                RETURN f.fKey AS fKey, f.nome AS nome, f.matricula AS matricula, count(r) AS fiscalizacoes
                ORDER BY fiscalizacoes DESC
                LIMIT $lim
                `,
                { lim: neo4jInteger(lim) },
            );

            return {
                topEmpresasPorGanhos: empresas.records.map((rec) => ({
                    cnpj: String(rec.get("cnpj") ?? ""),
                    nome: rec.get("nome") != null ? String(rec.get("nome")) : null,
                    ganhos: neo4jCount(rec.get("ganhos")),
                })),
                topSociosPorEmpresas: socios.records.map((rec) => ({
                    socioKey: String(rec.get("socioKey") ?? ""),
                    nome: rec.get("nome") != null ? String(rec.get("nome")) : null,
                    empresasDistintas: neo4jCount(rec.get("empresasDistintas")),
                })),
                topUnidadesGestoras: ugs.records.map((rec) => ({
                    ugKey: String(rec.get("ugKey") ?? ""),
                    sigla: rec.get("sigla") != null ? String(rec.get("sigla")) : null,
                    nome: rec.get("nome") != null ? String(rec.get("nome")) : null,
                    gestoes: neo4jCount(rec.get("gestoes")),
                })),
                topFiscais: fiscais.records.map((rec) => ({
                    fKey: String(rec.get("fKey") ?? ""),
                    nome: rec.get("nome") != null ? String(rec.get("nome")) : null,
                    matricula: rec.get("matricula") != null ? String(rec.get("matricula")) : null,
                    fiscalizacoes: neo4jCount(rec.get("fiscalizacoes")),
                })),
            };
        } finally {
            await session.close();
        }
    },

    async getSubgraph(params: {
        focus: "empresa" | "licitacao" | "socio";
        id: string;
        depth: number;
        limit: number;
    }): Promise<GraphSubgraphDto | null> {
        const maxNodes = Math.min(200, Math.max(20, Math.floor(params.limit)));
        const depth = Math.min(2, Math.max(1, Math.floor(params.depth)));

        if (params.focus === "licitacao") {
            const licId = Number.parseInt(params.id, 10);
            if (!Number.isFinite(licId) || licId < 1) return null;
            return expandFromLicitacao(licId, depth, maxNodes);
        }

        if (params.focus === "socio") {
            const socioKey = params.id.trim();
            if (!socioKey) return null;
            return expandFromSocio(socioKey, depth, maxNodes);
        }

        const cnpj = normalizeCnpjDigits(params.id);
        if (cnpj.length !== 14) return null;
        return expandFromEmpresa(cnpj, depth, maxNodes);
    },
};

async function expandFromLicitacao(
    licId: number,
    depth: number,
    maxNodes: number,
): Promise<GraphSubgraphDto | null> {
    const driver = getNeo4jDriver();
    const session = driver.session({ defaultAccessMode: neo4j.session.READ });
    const nodeMap = new Map<string, GraphNodeDto>();
    const edges: GraphEdgeDto[] = [];
    const edgeSeen = new Set<string>();

    try {
        const anchor = await session.run(`MATCH (l:Licitacao {id: $id}) RETURN l`, { id: neo4jInteger(licId) });
        if (anchor.records.length === 0) return null;
        const lNode = anchor.records[0].get("l") as Node;
        addNode(nodeMap, lNode, maxNodes);

        const rEmp = await session.run(
            `
            MATCH (e:Empresa)-[r:GANHOU]->(l:Licitacao {id: $id})
            RETURN e, r
            LIMIT 60
            `,
            { id: neo4jInteger(licId) },
        );
        for (const rec of rEmp.records) {
            const e = rec.get("e") as Node;
            const idE = addNode(nodeMap, e, maxNodes);
            const idL = stableIdFromNeo4jNode(lNode);
            if (idE && idL) addEdge(edges, edgeSeen, idE, idL, "GANHOU");
        }

        const rUg = await session.run(
            `
            MATCH (u:UnidadeGestora)-[r:GESTIONA]->(l:Licitacao {id: $id})
            RETURN u, r
            LIMIT 40
            `,
            { id: neo4jInteger(licId) },
        );
        for (const rec of rUg.records) {
            const u = rec.get("u") as Node;
            const idU = addNode(nodeMap, u, maxNodes);
            const idL = stableIdFromNeo4jNode(lNode);
            if (idU && idL) addEdge(edges, edgeSeen, idU, idL, "GESTIONA");
        }

        const rFis = await session.run(
            `
            MATCH (f:Fiscal)-[r:FISCALIZA]->(l:Licitacao {id: $id})
            RETURN f, r
            LIMIT 40
            `,
            { id: neo4jInteger(licId) },
        );
        for (const rec of rFis.records) {
            const f = rec.get("f") as Node;
            const idF = addNode(nodeMap, f, maxNodes);
            const idL = stableIdFromNeo4jNode(lNode);
            if (idF && idL) addEdge(edges, edgeSeen, idF, idL, "FISCALIZA");
        }

        const rCont = await session.run(
            `
            MATCH (l:Licitacao {id: $id})-[r:GEROU]->(c:Contrato)
            RETURN c, r
            LIMIT 40
            `,
            { id: neo4jInteger(licId) },
        );
        for (const rec of rCont.records) {
            const c = rec.get("c") as Node;
            const idC = addNode(nodeMap, c, maxNodes);
            const idL = stableIdFromNeo4jNode(lNode);
            if (idC && idL) addEdge(edges, edgeSeen, idL, idC, "GEROU");
        }

        const rItem = await session.run(
            `
            MATCH (l:Licitacao {id: $id})-[r:TEM]->(i:Item)
            RETURN i, r
            LIMIT 40
            `,
            { id: neo4jInteger(licId) },
        );
        for (const rec of rItem.records) {
            const i = rec.get("i") as Node;
            const idI = addNode(nodeMap, i, maxNodes);
            const idL = stableIdFromNeo4jNode(lNode);
            if (idI && idL) addEdge(edges, edgeSeen, idL, idI, "TEM");
        }

        if (depth >= 2) {
            const empresas = await session.run(
                `
                MATCH (e:Empresa)-[:GANHOU]->(l:Licitacao {id: $id})
                RETURN e.cnpj AS cnpj
                LIMIT 25
                `,
                { id: neo4jInteger(licId) },
            );
            for (const rec of empresas.records) {
                if (nodeMap.size >= maxNodes) break;
                const cnpj = String(rec.get("cnpj") ?? "");
                if (cnpj.length !== 14) continue;
                const rSoc = await session.run(
                    `
                    MATCH (s:Socio)-[r:SOCIO_DE]->(e:Empresa {cnpj: $cnpj})
                    RETURN s, r
                    LIMIT 20
                    `,
                    { cnpj },
                );
                const eRes = await session.run(`MATCH (e:Empresa {cnpj: $cnpj}) RETURN e`, { cnpj });
                const eNode = eRes.records[0]?.get("e") as Node | undefined;
                if (!eNode) continue;
                const idE = stableIdFromNeo4jNode(eNode);
                for (const sr of rSoc.records) {
                    if (nodeMap.size >= maxNodes) break;
                    const s = sr.get("s") as Node;
                    const idS = addNode(nodeMap, s, maxNodes);
                    if (idS && idE) addEdge(edges, edgeSeen, idS, idE, "SOCIO_DE");
                }
            }
        }

        return { nodes: [...nodeMap.values()], edges };
    } finally {
        await session.close();
    }
}

async function expandFromSocio(
    socioKey: string,
    depth: number,
    maxNodes: number,
): Promise<GraphSubgraphDto | null> {
    const driver = getNeo4jDriver();
    const session = driver.session({ defaultAccessMode: neo4j.session.READ });
    const nodeMap = new Map<string, GraphNodeDto>();
    const edges: GraphEdgeDto[] = [];
    const edgeSeen = new Set<string>();

    try {
        const anchor = await session.run(`MATCH (s:Socio {socioKey: $socioKey}) RETURN s`, {
            socioKey,
        });
        if (anchor.records.length === 0) return null;
        const sNode = anchor.records[0].get("s") as Node;
        addNode(nodeMap, sNode, maxNodes);
        const idS = stableIdFromNeo4jNode(sNode);
        if (!idS) return { nodes: [], edges: [] };

        const rEmp = await session.run(
            `
            MATCH (s:Socio {socioKey: $socioKey})-[r:SOCIO_DE]->(e:Empresa)
            RETURN e, r
            LIMIT 80
            `,
            { socioKey },
        );
        const cnpjs: string[] = [];
        for (const rec of rEmp.records) {
            const e = rec.get("e") as Node;
            const idE = addNode(nodeMap, e, maxNodes);
            if (idE && idS) addEdge(edges, edgeSeen, idS, idE, "SOCIO_DE");
            const rawCnpj = (e.properties as { cnpj?: unknown }).cnpj;
            if (rawCnpj != null) {
                const c = normalizeCnpjDigits(String(rawCnpj));
                if (c.length === 14) cnpjs.push(c);
            }
        }

        if (depth >= 2) {
            const uniqueCnpj = [...new Set(cnpjs)].slice(0, 20);
            for (const cnpj of uniqueCnpj) {
                if (nodeMap.size >= maxNodes) break;
                const eRes = await session.run(`MATCH (e:Empresa {cnpj: $cnpj}) RETURN e`, {
                    cnpj,
                });
                const eNode = eRes.records[0]?.get("e") as Node | undefined;
                const idE = eNode ? stableIdFromNeo4jNode(eNode) : null;

                const rLic = await session.run(
                    `
                    MATCH (e:Empresa {cnpj: $cnpj})-[r:GANHOU]->(l:Licitacao)
                    RETURN l, r
                    LIMIT 25
                    `,
                    { cnpj },
                );
                for (const rec of rLic.records) {
                    const l = rec.get("l") as Node;
                    const idL = addNode(nodeMap, l, maxNodes);
                    if (idE && idL) addEdge(edges, edgeSeen, idE, idL, "GANHOU");
                }
            }
        }

        return { nodes: [...nodeMap.values()], edges };
    } finally {
        await session.close();
    }
}

async function expandFromEmpresa(
    cnpj: string,
    depth: number,
    maxNodes: number,
): Promise<GraphSubgraphDto | null> {
    const driver = getNeo4jDriver();
    const session = driver.session({ defaultAccessMode: neo4j.session.READ });
    const nodeMap = new Map<string, GraphNodeDto>();
    const edges: GraphEdgeDto[] = [];
    const edgeSeen = new Set<string>();

    try {
        const anchor = await session.run(`MATCH (e:Empresa {cnpj: $cnpj}) RETURN e`, { cnpj });
        if (anchor.records.length === 0) return null;
        const eNode = anchor.records[0].get("e") as Node;
        addNode(nodeMap, eNode, maxNodes);
        const idE = stableIdFromNeo4jNode(eNode);
        if (!idE) return { nodes: [], edges: [] };

        const rLic = await session.run(
            `
            MATCH (e:Empresa {cnpj: $cnpj})-[r:GANHOU]->(l:Licitacao)
            RETURN l, r
            LIMIT 50
            `,
            { cnpj },
        );
        const licIds: number[] = [];
        for (const rec of rLic.records) {
            const l = rec.get("l") as Node;
            const idL = addNode(nodeMap, l, maxNodes);
            if (idL) {
                addEdge(edges, edgeSeen, idE, idL, "GANHOU");
                const rawId = (l.properties as { id?: unknown }).id;
                const nid = neo4j.isInt(rawId as Integer)
                    ? (rawId as Integer).toNumber()
                    : Number(rawId);
                if (Number.isFinite(nid)) licIds.push(nid);
            }
        }

        const rSoc = await session.run(
            `
            MATCH (s:Socio)-[r:SOCIO_DE]->(e:Empresa {cnpj: $cnpj})
            RETURN s, r
            LIMIT 40
            `,
            { cnpj },
        );
        for (const rec of rSoc.records) {
            const s = rec.get("s") as Node;
            const idS = addNode(nodeMap, s, maxNodes);
            if (idS && idE) addEdge(edges, edgeSeen, idS, idE, "SOCIO_DE");
        }

        if (depth >= 2) {
            const uniqueLic = [...new Set(licIds)].slice(0, 15);
            for (const licId of uniqueLic) {
                if (nodeMap.size >= maxNodes) break;
                const rUg = await session.run(
                    `
                    MATCH (u:UnidadeGestora)-[r:GESTIONA]->(l:Licitacao {id: $id})
                    RETURN u, r
                    LIMIT 10
                    `,
                    { id: neo4jInteger(licId) },
                );
                const lRes = await session.run(`MATCH (l:Licitacao {id: $id}) RETURN l`, { id: neo4jInteger(licId) });
                const lNode = lRes.records[0]?.get("l") as Node | undefined;
                const idL = lNode ? stableIdFromNeo4jNode(lNode) : null;
                for (const rec of rUg.records) {
                    const u = rec.get("u") as Node;
                    const idU = addNode(nodeMap, u, maxNodes);
                    if (idU && idL) addEdge(edges, edgeSeen, idU, idL, "GESTIONA");
                }

                const rFis = await session.run(
                    `
                    MATCH (f:Fiscal)-[r:FISCALIZA]->(l:Licitacao {id: $id})
                    RETURN f, r
                    LIMIT 10
                    `,
                    { id: neo4jInteger(licId) },
                );
                for (const rec of rFis.records) {
                    const f = rec.get("f") as Node;
                    const idF = addNode(nodeMap, f, maxNodes);
                    if (idF && idL) addEdge(edges, edgeSeen, idF, idL, "FISCALIZA");
                }

                const rOut = await session.run(
                    `
                    MATCH (e2:Empresa)-[r:GANHOU]->(l:Licitacao {id: $id})
                    WHERE e2.cnpj <> $cnpj
                    RETURN e2, r
                    LIMIT 15
                    `,
                    { id: neo4jInteger(licId), cnpj },
                );
                for (const rec of rOut.records) {
                    const e2 = rec.get("e2") as Node;
                    const idE2 = addNode(nodeMap, e2, maxNodes);
                    if (idE2 && idL) addEdge(edges, edgeSeen, idE2, idL, "GANHOU");
                }
            }
        }

        return { nodes: [...nodeMap.values()], edges };
    } finally {
        await session.close();
    }
}
