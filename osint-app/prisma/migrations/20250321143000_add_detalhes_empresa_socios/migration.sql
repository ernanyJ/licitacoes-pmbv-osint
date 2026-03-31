-- CreateTable
CREATE TABLE "detalhes_empresa" (
    "licitacao_empresa_id" INTEGER NOT NULL,
    "ano" INTEGER,
    "mes" INTEGER,
    "data" DATE,
    "cnpj_basico" TEXT,
    "razao_social" TEXT,
    "natureza_juridica" TEXT,
    "qualificacao_responsavel" TEXT,
    "capital_social" DECIMAL(20,2),
    "porte" TEXT,
    "ente_federativo" TEXT,

    CONSTRAINT "detalhes_empresa_pkey" PRIMARY KEY ("licitacao_empresa_id")
);

-- CreateTable
CREATE TABLE "socios" (
    "id" SERIAL NOT NULL,
    "licitacao_empresa_id" INTEGER NOT NULL,
    "ano" INTEGER,
    "mes" INTEGER,
    "data" DATE,
    "cnpj_basico" TEXT,
    "tipo" TEXT,
    "nome" TEXT,
    "documento" TEXT,
    "qualificacao" TEXT,
    "data_entrada_sociedade" DATE,
    "id_pais" TEXT,
    "cpf_representante_legal" TEXT,
    "nome_representante_legal" TEXT,
    "qualificacao_representante_legal" TEXT,
    "faixa_etaria" TEXT,

    CONSTRAINT "socios_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_socios_licitacao_empresa_id" ON "socios" ("licitacao_empresa_id");

-- AddForeignKey
ALTER TABLE "detalhes_empresa" ADD CONSTRAINT "detalhes_empresa_licitacao_empresa_id_fkey" FOREIGN KEY ("licitacao_empresa_id") REFERENCES "licitacao_empresas_vencedoras"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "socios" ADD CONSTRAINT "socios_licitacao_empresa_id_fkey" FOREIGN KEY ("licitacao_empresa_id") REFERENCES "licitacao_empresas_vencedoras"("id") ON DELETE CASCADE ON UPDATE CASCADE;
