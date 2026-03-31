import "dotenv/config";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { SocioCreateManyInput } from "../generated/prisma/models/Socio";
import { prisma } from "../src/config/prisma";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const ROOT = join(SCRIPT_DIR, "..");
const CSV_DETALHES = join(ROOT, "detalhes_empresa.csv");
const CSV_SOCIOS = join(ROOT, "quadro_sociotario.csv");

const BATCH = 500;

function normalizeCnpjBasico(cnpj: string): string | null {
  const digits = cnpj.replace(/\D/g, "");
  if (digits.length < 8) return null;
  return digits.slice(0, 8);
}

function emptyToNull(s: string): string | null {
  const t = s.trim();
  return t === "" ? null : t;
}

function parseIntOrNull(s: string): number | null {
  const t = s.trim();
  if (t === "") return null;
  const n = Number.parseInt(t, 10);
  return Number.isFinite(n) ? n : null;
}

function parseDateOrNull(s: string): Date | null {
  const t = s.trim();
  if (t === "") return null;
  const d = new Date(`${t}T12:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** CSV mínimo (campos entre aspas, vírgulas). */
function parseCsv(content: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let i = 0;

  const pushField = () => {
    row.push(field);
    field = "";
  };
  const pushRow = () => {
    if (row.some((c) => c.length > 0)) rows.push(row);
    row = [];
  };

  while (i < content.length) {
    const c = content[i]!;

    if (inQuotes) {
      if (c === '"') {
        if (content[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      field += c;
      i++;
      continue;
    }

    if (c === '"') {
      inQuotes = true;
      i++;
      continue;
    }
    if (c === ",") {
      pushField();
      i++;
      continue;
    }
    if (c === "\n") {
      pushField();
      pushRow();
      i++;
      continue;
    }
    if (c === "\r") {
      if (content[i + 1] === "\n") {
        pushField();
        pushRow();
        i += 2;
        continue;
      }
      pushField();
      pushRow();
      i++;
      continue;
    }

    field += c;
    i++;
  }

  pushField();
  pushRow();
  return rows;
}

function rowsToObjects(headers: string[], dataRows: string[][]): Record<string, string>[] {
  return dataRows.map((cells) => {
    const o: Record<string, string> = {};
    for (let h = 0; h < headers.length; h++) {
      o[headers[h]!] = cells[h] ?? "";
    }
    return o;
  });
}

async function main() {
  const empresas = await prisma.licitacaoEmpresaVencedora.findMany({
    select: { id: true, cnpj: true },
  });

  const byBasico = new Map<string, number[]>();
  for (const e of empresas) {
    const b = normalizeCnpjBasico(e.cnpj);
    if (b === null) continue;
    const list = byBasico.get(b) ?? [];
    list.push(e.id);
    byBasico.set(b, list);
  }

  const detalhesRaw = await readFile(CSV_DETALHES, "utf8");
  const sociosRaw = await readFile(CSV_SOCIOS, "utf8");

  const detalhesMatrix = parseCsv(detalhesRaw);
  const sociosMatrix = parseCsv(sociosRaw);

  if (detalhesMatrix.length < 2 || sociosMatrix.length < 2) {
    throw new Error("CSV vazio ou só cabeçalho.");
  }

  const detalhesHeaders = detalhesMatrix[0]!.map((h) => h.trim());
  const sociosHeaders = sociosMatrix[0]!.map((h) => h.trim());
  const detalhesRows = rowsToObjects(detalhesHeaders, detalhesMatrix.slice(1));
  const sociosRows = rowsToObjects(sociosHeaders, sociosMatrix.slice(1));

  const basicosAfetados = new Set<string>();
  for (const r of detalhesRows) {
    const b = normalizeCnpjBasico(r.cnpj_basico ?? "");
    if (b !== null && byBasico.has(b)) basicosAfetados.add(b);
  }
  for (const r of sociosRows) {
    const b = normalizeCnpjBasico(r.cnpj_basico ?? "");
    if (b !== null && byBasico.has(b)) basicosAfetados.add(b);
  }

  let detalhesSemMatch = 0;
  let sociosSemMatch = 0;

  const idsAfetados = new Set<number>();
  for (const b of basicosAfetados) {
    for (const id of byBasico.get(b) ?? []) idsAfetados.add(id);
  }

  if (idsAfetados.size > 0) {
    await prisma.socio.deleteMany({
      where: { licitacaoEmpresaId: { in: [...idsAfetados] } },
    });
  }

  for (const r of detalhesRows) {
    const b = normalizeCnpjBasico(r.cnpj_basico ?? "");
    if (b === null) {
      detalhesSemMatch++;
      continue;
    }
    const ids = byBasico.get(b);
    if (!ids?.length) {
      detalhesSemMatch++;
      continue;
    }

    const payload = {
      ano: parseIntOrNull(r.ano ?? ""),
      mes: parseIntOrNull(r.mes ?? ""),
      data: parseDateOrNull(r.data ?? ""),
      cnpjBasico: emptyToNull(r.cnpj_basico ?? ""),
      razaoSocial: emptyToNull(r.razao_social ?? ""),
      naturezaJuridica: emptyToNull(r.natureza_juridica ?? ""),
      qualificacaoResponsavel: emptyToNull(r.qualificacao_responsavel ?? ""),
      capitalSocial:
        r.capital_social?.trim() === "" || r.capital_social === undefined
          ? null
          : r.capital_social.trim(),
      porte: emptyToNull(r.porte ?? ""),
      enteFederativo: emptyToNull(r.ente_federativo ?? ""),
    };

    for (const licitacaoEmpresaId of ids) {
      await prisma.detalhesEmpresa.upsert({
        where: { licitacaoEmpresaId },
        create: { licitacaoEmpresaId, ...payload },
        update: payload,
      });
    }
  }

  const sociosCreate: SocioCreateManyInput[] = [];

  for (const r of sociosRows) {
    const b = normalizeCnpjBasico(r.cnpj_basico ?? "");
    if (b === null) {
      sociosSemMatch++;
      continue;
    }
    const ids = byBasico.get(b);
    if (!ids?.length) {
      sociosSemMatch++;
      continue;
    }

    const base = {
      ano: parseIntOrNull(r.ano ?? ""),
      mes: parseIntOrNull(r.mes ?? ""),
      data: parseDateOrNull(r.data ?? ""),
      cnpjBasico: emptyToNull(r.cnpj_basico ?? ""),
      tipo: emptyToNull(r.tipo ?? ""),
      nome: emptyToNull(r.nome ?? ""),
      documento: emptyToNull(r.documento ?? ""),
      qualificacao: emptyToNull(r.qualificacao ?? ""),
      dataEntradaSociedade: parseDateOrNull(r.data_entrada_sociedade ?? ""),
      idPais: emptyToNull(r.id_pais ?? ""),
      cpfRepresentanteLegal: emptyToNull(r.cpf_representante_legal ?? ""),
      nomeRepresentanteLegal: emptyToNull(r.nome_representante_legal ?? ""),
      qualificacaoRepresentanteLegal: emptyToNull(r.qualificacao_representante_legal ?? ""),
      faixaEtaria: emptyToNull(r.faixa_etaria ?? ""),
    };

    for (const licitacaoEmpresaId of ids) {
      sociosCreate.push({ licitacaoEmpresaId, ...base });
    }
  }

  for (let i = 0; i < sociosCreate.length; i += BATCH) {
    const chunk = sociosCreate.slice(i, i + BATCH);
    await prisma.socio.createMany({ data: chunk });
  }

  console.log(
    `detalhes_empresa: upserts concluídos (linhas CSV: ${detalhesRows.length}, sem empresa correspondente: ${detalhesSemMatch}).`,
  );
  console.log(
    `socios: ${sociosCreate.length} registros inseridos (linhas CSV: ${sociosRows.length}, sem empresa correspondente: ${sociosSemMatch}).`,
  );
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
