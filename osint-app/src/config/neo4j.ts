import "dotenv/config";
import neo4j, { type Driver } from "neo4j-driver";

let driver: Driver | null = null;

export function getNeo4jDriver(): Driver {
    if (driver) return driver;
    const uri = process.env.NEO4J_URI;
    const user = process.env.NEO4J_USER;
    const password = process.env.NEO4J_PASSWORD;
    if (!uri || !user || password === undefined) {
        throw new Error("NEO4J_URI, NEO4J_USER, and NEO4J_PASSWORD must be set");
    }
    driver = neo4j.driver(uri, neo4j.auth.basic(user, password), {
        connectionAcquisitionTimeout: 30_000,
    });
    return driver;
}

export async function closeNeo4jDriver(): Promise<void> {
    if (driver) {
        await driver.close();
        driver = null;
    }
}
