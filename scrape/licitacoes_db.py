"""DDL e helpers de schema para licitacoes (step1) e detalhes (step2)."""

from sqlalchemy import text


def ensure_progress_table(conn, default_step: int = 1):
    conn.execute(
        text("""
        CREATE TABLE IF NOT EXISTS licitacoes_progress (
            id INTEGER PRIMARY KEY,
            current_step INTEGER,
            last_processed_page INTEGER DEFAULT 0,
            last_processed_licitacao_id INTEGER,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """)
    )
    conn.execute(
        text(
            "ALTER TABLE licitacoes_progress ALTER COLUMN last_processed_page SET DEFAULT 0"
        )
    )
    conn.execute(
        text("""
        ALTER TABLE licitacoes_progress
        ADD COLUMN IF NOT EXISTS last_processed_licitacao_id INTEGER
        """)
    )
    conn.execute(
        text("""
        INSERT INTO licitacoes_progress (id, current_step, last_processed_page, last_processed_licitacao_id)
        VALUES (1, :step, 0, NULL)
        ON CONFLICT (id) DO NOTHING
        """),
        {"step": default_step},
    )


def ensure_licitacoes_table(conn):
    conn.execute(
        text(
            "CREATE TABLE IF NOT EXISTS licitacoes (id INTEGER PRIMARY KEY, data_abertura TEXT, objeto TEXT, modalidade TEXT, n_processo TEXT, valor BIGINT, situacao_licitacao TEXT)"
        )
    )
    conn.execute(
        text(
            """
            DO $$
            BEGIN
              IF EXISTS (
                SELECT 1 FROM information_schema.columns
                WHERE table_schema = 'public' AND table_name = 'licitacoes'
                  AND column_name = 'valor'
                  AND data_type IN ('real', 'numeric', 'double precision')
              ) THEN
                ALTER TABLE licitacoes
                  ALTER COLUMN valor TYPE BIGINT
                  USING (round(valor::numeric * 100))::bigint;
              END IF;
            END $$;
            """
        )
    )


def ensure_step2_tables(conn):
    conn.execute(
        text("""
        CREATE TABLE IF NOT EXISTS licitacoes_detalhes (
            licitacao_id INTEGER PRIMARY KEY REFERENCES licitacoes(id) ON DELETE CASCADE,
            data_abertura DATE,
            data_publicacao DATE,
            local_publicado TEXT,
            local_execucao TEXT,
            status_entrega TEXT,
            situacao TEXT,
            modalidade TEXT,
            data_homologacao DATE,
            publicacao_homologacao TEXT,
            valor_estimado_centavos BIGINT,
            valor_licitado_centavos BIGINT,
            valor_total_itens_centavos BIGINT,
            raw_payload JSONB,
            fetch_erro TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """)
    )
    conn.execute(
        text("""
        ALTER TABLE licitacoes_detalhes
        ADD COLUMN IF NOT EXISTS fetch_erro TEXT
        """)
    )
    conn.execute(
        text("""
        CREATE TABLE IF NOT EXISTS licitacao_unidades_gestoras (
            id SERIAL PRIMARY KEY,
            licitacao_id INTEGER NOT NULL REFERENCES licitacoes(id) ON DELETE CASCADE,
            ordem TEXT,
            sigla TEXT,
            nome TEXT
        )
        """)
    )
    conn.execute(
        text(
            "CREATE INDEX IF NOT EXISTS idx_licitacao_unidades_licitacao_id ON licitacao_unidades_gestoras(licitacao_id)"
        )
    )
    conn.execute(
        text("""
        CREATE TABLE IF NOT EXISTS licitacao_itens (
            id SERIAL PRIMARY KEY,
            licitacao_id INTEGER NOT NULL REFERENCES licitacoes(id) ON DELETE CASCADE,
            objeto TEXT,
            tipo TEXT,
            fonte_recurso TEXT,
            unidade TEXT,
            qtd TEXT,
            valor_item_centavos BIGINT,
            total_centavos BIGINT
        )
        """)
    )
    conn.execute(
        text(
            "CREATE INDEX IF NOT EXISTS idx_licitacao_itens_licitacao_id ON licitacao_itens(licitacao_id)"
        )
    )
    conn.execute(
        text("""
        CREATE TABLE IF NOT EXISTS licitacao_fiscais (
            id SERIAL PRIMARY KEY,
            licitacao_id INTEGER NOT NULL REFERENCES licitacoes(id) ON DELETE CASCADE,
            matricula TEXT,
            nome TEXT,
            fiscal_tipo TEXT,
            n_portaria TEXT,
            diario_oficial TEXT
        )
        """)
    )
    conn.execute(
        text(
            "CREATE INDEX IF NOT EXISTS idx_licitacao_fiscais_licitacao_id ON licitacao_fiscais(licitacao_id)"
        )
    )
    conn.execute(
        text("""
        CREATE TABLE IF NOT EXISTS licitacao_empresas_vencedoras (
            id SERIAL PRIMARY KEY,
            licitacao_id INTEGER NOT NULL REFERENCES licitacoes(id) ON DELETE CASCADE,
            cnpj TEXT NOT NULL,
            nome TEXT,
            UNIQUE (licitacao_id, cnpj)
        )
        """)
    )
    conn.execute(
        text(
            "CREATE INDEX IF NOT EXISTS idx_licitacao_empresas_licitacao_id ON licitacao_empresas_vencedoras(licitacao_id)"
        )
    )
    conn.execute(
        text("""
        CREATE TABLE IF NOT EXISTS licitacao_empresa_contratos (
            id SERIAL PRIMARY KEY,
            licitacao_empresa_id INTEGER NOT NULL REFERENCES licitacao_empresas_vencedoras(id) ON DELETE CASCADE,
            tipo TEXT,
            contrato TEXT,
            assinatura TEXT,
            valor_centavos BIGINT,
            vigencia_inicio DATE,
            vigencia_fim DATE
        )
        """)
    )
    conn.execute(
        text(
            "CREATE INDEX IF NOT EXISTS idx_licitacao_empresa_contratos_empresa ON licitacao_empresa_contratos(licitacao_empresa_id)"
        )
    )
