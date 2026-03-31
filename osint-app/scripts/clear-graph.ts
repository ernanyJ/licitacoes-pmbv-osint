import "dotenv/config";
import { closeNeo4jDriver, getNeo4jDriver } from "../src/config/neo4j";
import { graphSyncService } from "../src/modules/graph/service";

const uri = process.env.NEO4J_URI ?? "(não definido)";
console.log(`[graph:clear] Neo4j URI: ${uri}`);

console.log("[graph:clear] Verificando conexão com o Neo4j...");
await getNeo4jDriver().verifyConnectivity();
console.log("[graph:clear] Conexão OK.");

const { nodesRemoved, relationshipsRemoved } = await graphSyncService.clearGraphDatabase();

console.log(
    `[graph:clear] Finalizado. Removidos ${nodesRemoved} nós e ${relationshipsRemoved} arestas (contagem pré-delete).`
);
await closeNeo4jDriver();
console.log("[graph:clear] Driver Neo4j encerrado.");
