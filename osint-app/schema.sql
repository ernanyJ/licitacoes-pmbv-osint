--
-- PostgreSQL database dump
--

\restrict xQcpRT22aJcwzdVoSQ1fRyNoAs1IyIQLMB5O8VBo0T3GRYXJHsPhi9goTCZ3x7h

-- Dumped from database version 16.13 (Debian 16.13-1.pgdg13+1)
-- Dumped by pg_dump version 16.13 (Debian 16.13-1.pgdg13+1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: licitacao_empresa_contratos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.licitacao_empresa_contratos (
    id integer NOT NULL,
    licitacao_empresa_id integer NOT NULL,
    tipo text,
    contrato text,
    assinatura text,
    valor_centavos bigint,
    vigencia_inicio date,
    vigencia_fim date
);


--
-- Name: licitacao_empresa_contratos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.licitacao_empresa_contratos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: licitacao_empresa_contratos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.licitacao_empresa_contratos_id_seq OWNED BY public.licitacao_empresa_contratos.id;


--
-- Name: licitacao_empresas_vencedoras; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.licitacao_empresas_vencedoras (
    id integer NOT NULL,
    licitacao_id integer NOT NULL,
    cnpj text NOT NULL,
    nome text
);


--
-- Name: licitacao_empresas_vencedoras_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.licitacao_empresas_vencedoras_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: licitacao_empresas_vencedoras_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.licitacao_empresas_vencedoras_id_seq OWNED BY public.licitacao_empresas_vencedoras.id;


--
-- Name: detalhes_empresa; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.detalhes_empresa (
    licitacao_empresa_id integer NOT NULL,
    ano integer,
    mes integer,
    data date,
    cnpj_basico text,
    razao_social text,
    natureza_juridica text,
    qualificacao_responsavel text,
    capital_social numeric(20,2),
    porte text,
    ente_federativo text
);


--
-- Name: socios; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.socios (
    id integer NOT NULL,
    licitacao_empresa_id integer NOT NULL,
    ano integer,
    mes integer,
    data date,
    cnpj_basico text,
    tipo text,
    nome text,
    documento text,
    qualificacao text,
    data_entrada_sociedade date,
    id_pais text,
    cpf_representante_legal text,
    nome_representante_legal text,
    qualificacao_representante_legal text,
    faixa_etaria text
);


--
-- Name: socios_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.socios_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: socios_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.socios_id_seq OWNED BY public.socios.id;


--
-- Name: licitacao_fiscais; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.licitacao_fiscais (
    id integer NOT NULL,
    licitacao_id integer NOT NULL,
    matricula text,
    nome text,
    fiscal_tipo text,
    n_portaria text,
    diario_oficial text
);


--
-- Name: licitacao_fiscais_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.licitacao_fiscais_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: licitacao_fiscais_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.licitacao_fiscais_id_seq OWNED BY public.licitacao_fiscais.id;


--
-- Name: licitacao_itens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.licitacao_itens (
    id integer NOT NULL,
    licitacao_id integer NOT NULL,
    objeto text,
    tipo text,
    fonte_recurso text,
    unidade text,
    qtd text,
    valor_item_centavos bigint,
    total_centavos bigint
);


--
-- Name: licitacao_itens_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.licitacao_itens_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: licitacao_itens_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.licitacao_itens_id_seq OWNED BY public.licitacao_itens.id;


--
-- Name: licitacao_unidades_gestoras; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.licitacao_unidades_gestoras (
    id integer NOT NULL,
    licitacao_id integer NOT NULL,
    ordem text,
    sigla text,
    nome text
);


--
-- Name: licitacao_unidades_gestoras_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.licitacao_unidades_gestoras_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: licitacao_unidades_gestoras_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.licitacao_unidades_gestoras_id_seq OWNED BY public.licitacao_unidades_gestoras.id;


--
-- Name: licitacoes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.licitacoes (
    id integer NOT NULL,
    data_abertura text,
    objeto text,
    modalidade text,
    n_processo text,
    valor bigint,
    situacao_licitacao text
);


--
-- Name: licitacoes_detalhes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.licitacoes_detalhes (
    licitacao_id integer NOT NULL,
    data_abertura date,
    data_publicacao date,
    local_publicado text,
    local_execucao text,
    status_entrega text,
    situacao text,
    modalidade text,
    data_homologacao date,
    publicacao_homologacao text,
    valor_estimado_centavos bigint,
    valor_licitado_centavos bigint,
    valor_total_itens_centavos bigint,
    raw_payload jsonb,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    fetch_erro text
);


--
-- Name: licitacoes_progress; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.licitacoes_progress (
    id integer NOT NULL,
    current_step integer,
    last_processed_page integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    last_processed_licitacao_id integer
);


--
-- Name: licitacao_empresa_contratos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.licitacao_empresa_contratos ALTER COLUMN id SET DEFAULT nextval('public.licitacao_empresa_contratos_id_seq'::regclass);


--
-- Name: licitacao_empresas_vencedoras id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.licitacao_empresas_vencedoras ALTER COLUMN id SET DEFAULT nextval('public.licitacao_empresas_vencedoras_id_seq'::regclass);


--
-- Name: socios id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.socios ALTER COLUMN id SET DEFAULT nextval('public.socios_id_seq'::regclass);


--
-- Name: licitacao_fiscais id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.licitacao_fiscais ALTER COLUMN id SET DEFAULT nextval('public.licitacao_fiscais_id_seq'::regclass);


--
-- Name: licitacao_itens id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.licitacao_itens ALTER COLUMN id SET DEFAULT nextval('public.licitacao_itens_id_seq'::regclass);


--
-- Name: licitacao_unidades_gestoras id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.licitacao_unidades_gestoras ALTER COLUMN id SET DEFAULT nextval('public.licitacao_unidades_gestoras_id_seq'::regclass);


--
-- Name: licitacao_empresa_contratos licitacao_empresa_contratos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.licitacao_empresa_contratos
    ADD CONSTRAINT licitacao_empresa_contratos_pkey PRIMARY KEY (id);


--
-- Name: licitacao_empresas_vencedoras licitacao_empresas_vencedoras_licitacao_id_cnpj_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.licitacao_empresas_vencedoras
    ADD CONSTRAINT licitacao_empresas_vencedoras_licitacao_id_cnpj_key UNIQUE (licitacao_id, cnpj);


--
-- Name: licitacao_empresas_vencedoras licitacao_empresas_vencedoras_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.licitacao_empresas_vencedoras
    ADD CONSTRAINT licitacao_empresas_vencedoras_pkey PRIMARY KEY (id);


--
-- Name: detalhes_empresa detalhes_empresa_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.detalhes_empresa
    ADD CONSTRAINT detalhes_empresa_pkey PRIMARY KEY (licitacao_empresa_id);


--
-- Name: socios socios_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.socios
    ADD CONSTRAINT socios_pkey PRIMARY KEY (id);


--
-- Name: licitacao_fiscais licitacao_fiscais_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.licitacao_fiscais
    ADD CONSTRAINT licitacao_fiscais_pkey PRIMARY KEY (id);


--
-- Name: licitacao_itens licitacao_itens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.licitacao_itens
    ADD CONSTRAINT licitacao_itens_pkey PRIMARY KEY (id);


--
-- Name: licitacao_unidades_gestoras licitacao_unidades_gestoras_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.licitacao_unidades_gestoras
    ADD CONSTRAINT licitacao_unidades_gestoras_pkey PRIMARY KEY (id);


--
-- Name: licitacoes_detalhes licitacoes_detalhes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.licitacoes_detalhes
    ADD CONSTRAINT licitacoes_detalhes_pkey PRIMARY KEY (licitacao_id);


--
-- Name: licitacoes licitacoes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.licitacoes
    ADD CONSTRAINT licitacoes_pkey PRIMARY KEY (id);


--
-- Name: licitacoes_progress licitacoes_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.licitacoes_progress
    ADD CONSTRAINT licitacoes_progress_pkey PRIMARY KEY (id);


--
-- Name: idx_licitacao_empresa_contratos_empresa; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_licitacao_empresa_contratos_empresa ON public.licitacao_empresa_contratos USING btree (licitacao_empresa_id);


--
-- Name: idx_socios_licitacao_empresa_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_socios_licitacao_empresa_id ON public.socios USING btree (licitacao_empresa_id);


--
-- Name: idx_licitacao_empresas_licitacao_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_licitacao_empresas_licitacao_id ON public.licitacao_empresas_vencedoras USING btree (licitacao_id);


--
-- Name: idx_licitacao_fiscais_licitacao_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_licitacao_fiscais_licitacao_id ON public.licitacao_fiscais USING btree (licitacao_id);


--
-- Name: idx_licitacao_itens_licitacao_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_licitacao_itens_licitacao_id ON public.licitacao_itens USING btree (licitacao_id);


--
-- Name: idx_licitacao_unidades_licitacao_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_licitacao_unidades_licitacao_id ON public.licitacao_unidades_gestoras USING btree (licitacao_id);


--
-- Name: licitacao_empresa_contratos licitacao_empresa_contratos_licitacao_empresa_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.licitacao_empresa_contratos
    ADD CONSTRAINT licitacao_empresa_contratos_licitacao_empresa_id_fkey FOREIGN KEY (licitacao_empresa_id) REFERENCES public.licitacao_empresas_vencedoras(id) ON DELETE CASCADE;


--
-- Name: detalhes_empresa detalhes_empresa_licitacao_empresa_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.detalhes_empresa
    ADD CONSTRAINT detalhes_empresa_licitacao_empresa_id_fkey FOREIGN KEY (licitacao_empresa_id) REFERENCES public.licitacao_empresas_vencedoras(id) ON DELETE CASCADE;


--
-- Name: socios socios_licitacao_empresa_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.socios
    ADD CONSTRAINT socios_licitacao_empresa_id_fkey FOREIGN KEY (licitacao_empresa_id) REFERENCES public.licitacao_empresas_vencedoras(id) ON DELETE CASCADE;


--
-- Name: licitacao_empresas_vencedoras licitacao_empresas_vencedoras_licitacao_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.licitacao_empresas_vencedoras
    ADD CONSTRAINT licitacao_empresas_vencedoras_licitacao_id_fkey FOREIGN KEY (licitacao_id) REFERENCES public.licitacoes(id) ON DELETE CASCADE;


--
-- Name: licitacao_fiscais licitacao_fiscais_licitacao_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.licitacao_fiscais
    ADD CONSTRAINT licitacao_fiscais_licitacao_id_fkey FOREIGN KEY (licitacao_id) REFERENCES public.licitacoes(id) ON DELETE CASCADE;


--
-- Name: licitacao_itens licitacao_itens_licitacao_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.licitacao_itens
    ADD CONSTRAINT licitacao_itens_licitacao_id_fkey FOREIGN KEY (licitacao_id) REFERENCES public.licitacoes(id) ON DELETE CASCADE;


--
-- Name: licitacao_unidades_gestoras licitacao_unidades_gestoras_licitacao_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.licitacao_unidades_gestoras
    ADD CONSTRAINT licitacao_unidades_gestoras_licitacao_id_fkey FOREIGN KEY (licitacao_id) REFERENCES public.licitacoes(id) ON DELETE CASCADE;


--
-- Name: licitacoes_detalhes licitacoes_detalhes_licitacao_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.licitacoes_detalhes
    ADD CONSTRAINT licitacoes_detalhes_licitacao_id_fkey FOREIGN KEY (licitacao_id) REFERENCES public.licitacoes(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict xQcpRT22aJcwzdVoSQ1fRyNoAs1IyIQLMB5O8VBo0T3GRYXJHsPhi9goTCZ3x7h

