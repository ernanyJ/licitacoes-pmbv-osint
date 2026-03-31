# OSINT — Painel de inteligência sobre licitações (Boa Vista/RR)

Sistema que **consolida, enriquece e visualiza** informações já públicas sobre **licitações e contratos** da Prefeitura Municipal de Boa Vista (RR), cruzando o [Portal da Transparência](https://transparencia.boavista.rr.gov.br/) com cadastro empresarial (CNPJ, sócios) e oferecendo um **painel analítico** e um **grafo de relações** para leitura mais clara dos dados — sem substituir a fonte oficial.

---

## Para que serve

No portal de transparência, licitações aparecem em **listagens e telas isoladas**. Para comparar fornecedores, ver **para onde vai o gasto** por secretaria ou período, ou entender **vínculos entre empresas vencedoras e quadro societário**, trabalhar só no site original é trabalhoso e fácil de interpretar de forma incompleta.

Este repositório implementa um **fluxo ponta a ponta**:

1. **Coleta estruturada** dos dados do portal (scrapers em Python → PostgreSQL).
2. **Enriquecimento** das empresas vencedoras com dados cadastrais e societários alinhados ao universo CNPJ (bases públicas).
3. **API** (Bun/Elysia) que expõe consultas, agregações e sincronização com **Neo4j** (grafo).
4. **Painel web** (React) com busca, rankings, séries temporais, visão por unidade gestora/secretaria, exploração em grafo e, opcionalmente, **insights em linguagem natural** (Gemini) a partir de um *snapshot* estatístico do período.

**Objetivo:** apoiar **análise, transparência, auditoria, jornalismo de dados e gestão** com visão consolidada e rastreável — sempre com a ressalva de que **qualquer conclusão sensível deve ser conferida na fonte oficial** e que o painel **não acusa, não denuncia e não imputa ilícito**; apenas organiza e exibe dados públicos de forma analítica.

---

## Fonte dos dados e uso responsável

- **Primária:** divulgações de contratos e licitações no portal da transparência de Boa Vista/RR.
- **Complementar:** enriquecimento por CNPJ (detalhes e sócios), conforme os dados carregados no pipeline.

O frontend reforça um **aviso legal/ético** ao abrir o painel: possíveis erros, atrasos ou divergências em relação ao portal; interpretações incorretas (por exemplo, associar o painel a “denúncia de corrupção”) não correspondem ao propósito do sistema. **Referência canônica:** [https://transparencia.boavista.rr.gov.br/](https://transparencia.boavista.rr.gov.br/)

---

## O que o painel oferece (usabilidade)

| Área no painel | O que o usuário ganha |
|----------------|------------------------|
| **Busca de licitações** | Localizar processos por termos e aprofundar em detalhes quando disponíveis na base. |
| **Secretarias & gastos** | Gasto agregado por período e unidade gestora, para contextualizar “onde” e “quanto”. |
| **Resumo & rankings** | Visão consolidada e rankings; atenção: alguns rankings de valor refletem o subconjunto com **detalhe** carregado (`licitacoes_detalhes`), não necessariamente todo o universo em todos os cortes. |
| **Grafo (Neo4j)** | Exploração de relações (licitações, empresas, vitórias, sócios) e métricas do grafo — útil para ver **concentração e rede**, não para julgamento automático. |
| **Séries temporais** | Evolução ao longo do tempo, comparável ao recorte por secretaria quando ajustado o período. |
| **Tabelas / amostras** | Acesso direto a listagens para checagem e exportação mental dos números. |
| **Insights (IA)** | Texto gerado a partir de agregados do período (requer `GEMINI_API_KEY`); é **auxiliar**, não prova nem substitui a leitura dos dados brutos e do portal. |

Atalho de tema no painel: tecla **d** alterna claro/escuro.

---

## Capturas de tela do painel

Busca por licitações (barra superior e resultados).

![Busca de licitações no painel](media/search-bar.png)

Resumo, rankings e visão geral dos blocos analíticos.

![Resumo e overview do painel](media/overview.png)

Secretarias e gastos por unidade gestora, com recorte de período.

![Secretarias e séries por unidade gestora](media/secretarias-timeseries.png)

Série temporal de despesas (evolução no tempo).

![Série temporal de despesas](media/expenses-timeserie.png)

Grafo Neo4j: visão geral das métricas e da exploração local.

![Visão geral do grafo Neo4j](media/graph-overview.png)

Exploração do grafo com foco em vínculos de sócios.

![Exploração do grafo — sócios](media/explore-graph-socio.png)

Painel de insights gerados a partir dos agregados do período (IA auxiliar; requer configuração da API).

![Insights em linguagem natural no painel](media/ia-insights.png)

---

## Quem costuma usar

- **Equipes de transparência, controle interno ou auditoria** — cruzamentos auditáveis entre portal e cadastro público.
- **Gestão e compras** — visão de concentração e de gasto por órgão/período.
- **Analistas e pesquisadores** — padrões temporais e de rede difíceis de ver só em planilhas isoladas.
- **Desenvolvedores** — API documentada em **`/openapi`** (OpenAPI interativa) e modelo de dados explícito no Prisma.

---

## Arquitetura e portas

Monorepo em três pacotes: **API** (`osint-app/`), **interface** (`osint-front/`) e **scrapers** (`scrape/`), com Postgres e Neo4j via Docker.

| Serviço     | Porta (padrão) | Observação                          |
|-------------|----------------|-------------------------------------|
| API         | 3000           | `bun run dev` em `osint-app/`       |
| UI (Vite)   | 5173           | `pnpm dev` em `osint-front/`        |
| Postgres    | 5432           | Docker                              |
| Neo4j HTTP  | 7474           | Browser UI                          |
| Neo4j Bolt  | 7687           | Driver / API                        |
| pgAdmin     | 5050           | Opcional                            |

### Pacotes

| Pasta         | Função |
|---------------|--------|
| `osint-app/`  | Backend Bun + Elysia + Prisma + Neo4j + insights (Gemini opcional) |
| `osint-front/`| React + Vite + painel analítico |
| `scrape/`     | Scraping do portal → PostgreSQL (`DATABASE_URL`) |

### Documentação da API (OpenAPI)

O backend registra o plugin [`@elysiajs/openapi`](https://github.com/elysiajs/elysia-openapi) com a rota padrão **`/openapi`**. Com a API no ar, abra no navegador:

**http://localhost:3000/openapi**

Nessa página você vê **todas as rotas** do projeto, métodos HTTP, parâmetros, corpos de requisição e modelos de resposta — documentação interativa gerada a partir dos controllers Elysia.

---

## Como rodar (referência técnica)

### Pré-requisitos

- [Bun](https://bun.sh/) (API + Prisma)
- [pnpm](https://pnpm.io/) (frontend)
- Python 3.11+ (scrapers)
- Docker + Docker Compose

### Passos

1. Na **raiz** do repositório:

   ```bash
   cp .env.example .env
   ```

   Ajuste senhas (`POSTGRES_*`, `NEO4J_AUTH`, etc.) e, se for usar insights por IA, `GEMINI_API_KEY`.

2. Suba a infraestrutura:

   ```bash
   bun run docker:up
   ```

   (Ou `docker compose up -d` na raiz.)

3. Dependências:

   ```bash
   cd osint-app && bun install && cd ..
   cd osint-front && pnpm install && cd ..
   cd scrape && python -m venv venv && source venv/bin/activate && pip install -r requirements.txt && cd ..
   ```

4. Banco (Prisma), a partir da raiz:

   ```bash
   bun run db:generate
   bun run db:migrate
   ```

   Novas migrações em desenvolvimento: `bun run db:migrate:dev`.

5. **Popular dados** (opcional): Postgres no ar e `DATABASE_URL` alinhado ao `.env` da raiz:

   ```bash
   cd scrape
   source venv/bin/activate
   python scraper_step1.py
   python scraper_step2.py
   ```

6. API e UI:

   - `bun run dev:api` e, em outro terminal, `bun run dev:ui`
   - Ou os dois: `bun run dev`

   - API: http://localhost:3000 — documentação das rotas: http://localhost:3000/openapi  
   - UI: http://localhost:5173 (em dev, `/api` é proxied para a API)

Sincronização do grafo: comando `graph:sync` no backend (conforme rodapé do painel), quando aplicável ao seu fluxo.

---

## Variáveis de ambiente

- **Canônico:** `.env` na raiz (ver `.env.example`). API e Prisma usam esse arquivo nos scripts `bun run …` da raiz (`DOTENV_CONFIG_PATH=../.env`).
- **Scrapers:** carregam o `.env` da raiz (ver `scrape/env.py`).
- **Frontend:** `VITE_*`; em desenvolvimento o padrão costuma ser `VITE_API_BASE=/api` (proxy no Vite). Pode definir na raiz ou em `osint-front/.env.development`.

---

## Git

Repositório único na raiz; ignores em `.gitignore` na raiz. Se antes havia `.git` dentro de subpastas, o histórico antigo pode existir apenas em clones anteriores.
