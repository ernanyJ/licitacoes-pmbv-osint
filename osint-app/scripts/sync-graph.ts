import "dotenv/config";
import { closeNeo4jDriver, getNeo4jDriver } from "../src/config/neo4j";
import { graphSyncService } from "../src/modules/graph/service";

const uri = process.env.NEO4J_URI ?? "(não definido)";
console.log(`[graph:sync] Início. Neo4j URI: ${uri}`);
console.log("[graph:sync] Fonte de dados: PostgreSQL (Prisma / DATABASE_URL).");
console.log(
    "[graph:sync] Relações gravadas: Empresa-[:GANHOU]->Licitacao (nó Empresa enriquecido com detalhes quando existirem), " +
        "Socio-[:SOCIO_DE]->Empresa (no máximo uma aresta por par Sócio–Empresa), Licitacao-[:GEROU]->Contrato, Licitacao-[:TEM]->Item, " +
        "Fiscal-[:FISCALIZA]->Licitacao (+ UnidadeGestora-[:GESTIONA]->Licitacao)."
);
console.log(
    "[graph:sync] Se o grafo já tinha tipos antigos (VENCEU, TEM_CONTRATO, REFERENTE_A, ITEM_DE), rode scripts/clear-graph.ts antes de sincronizar de novo."
);

console.log("[graph:sync] Verificando conexão com o Neo4j...");
await getNeo4jDriver().verifyConnectivity();
console.log("[graph:sync] Neo4j acessível.");

const { processed } = await graphSyncService.syncFromPostgres();

console.log(
    `[graph:sync] Encerrado com sucesso. Licitações sincronizadas nesta execução: ${processed} (MERGE de nós e arestas conforme modelo acima).`
);
await closeNeo4jDriver();
console.log("[graph:sync] Driver Neo4j encerrado.");
