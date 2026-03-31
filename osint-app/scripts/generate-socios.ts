import "dotenv/config";
import { writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "../src/config/prisma";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const OUT_SOCIOS = join(SCRIPT_DIR, "populate-socios-socios.sql");
const OUT_EMPRESAS = join(SCRIPT_DIR, "populate-socios-empresas.sql");

function normalizeCnpjBasico(cnpj: string): string | null {
    const digits = cnpj.replace(/\D/g, "");
    if (digits.length < 8) return null;
    return digits.slice(0, 8);
}

/** Literal string para BigQuery SQL (`'...'`); aspas simples escapadas como `''`. */
function quoteLiteral(s: string): string {
    return `'${s.replace(/'/g, "''")}'`;
}

function buildInList(cnpjBasicos: string[]): string {
    return cnpjBasicos.map(quoteLiteral).join(", ");
}

function buildSociosSql(cnpjBasicos: string[]): string {
    const list = buildInList(cnpjBasicos);
    return [
        "-- basedosdados.br_me_cnpj.socios — cnpj_basico distintos das empresas vencedoras (dedupe por documento / data)",
        "SELECT *",
        "FROM `basedosdados.br_me_cnpj.socios`",
        `WHERE cnpj_basico IN (${list})`,
        "QUALIFY ROW_NUMBER() OVER (",
        "  PARTITION BY cnpj_basico, documento",
        "  ORDER BY data DESC",
        ") = 1;",
        "",
    ].join("\n");
}

function buildEmpresasSql(cnpjBasicos: string[]): string {
    const list = buildInList(cnpjBasicos);
    return [
        "-- basedosdados.br_me_cnpj.empresas — cnpj_basico distintos das empresas vencedoras (dedupe por data)",
        "SELECT *",
        "FROM `basedosdados.br_me_cnpj.empresas`",
        `WHERE cnpj_basico IN (${list})`,
        "QUALIFY ROW_NUMBER() OVER (",
        "  PARTITION BY cnpj_basico",
        "  ORDER BY data DESC",
        ") = 1;",
        "",
    ].join("\n");
}

try {
    const rows = await prisma.licitacaoEmpresaVencedora.groupBy({
        by: ["cnpj"],
        _count: true,
    });

    const basicoSet = new Set<string>();
    for (const row of rows) {
        const b = normalizeCnpjBasico(row.cnpj);
        if (b === null) continue;
        basicoSet.add(b);
    }

    const cnpjBasicos = [...basicoSet].sort();

    if (cnpjBasicos.length === 0) {
        await Promise.all([
            writeFile(OUT_SOCIOS, "-- Nenhum cnpj_basico válido encontrado em licitacao_empresas_vencedoras.\n", "utf8"),
            writeFile(OUT_EMPRESAS, "-- Nenhum cnpj_basico válido encontrado em licitacao_empresas_vencedoras.\n", "utf8"),
        ]);
    } else {
        await Promise.all([
            writeFile(OUT_SOCIOS, buildSociosSql(cnpjBasicos), "utf8"),
            writeFile(OUT_EMPRESAS, buildEmpresasSql(cnpjBasicos), "utf8"),
        ]);
    }
} finally {
    await prisma.$disconnect();
}
