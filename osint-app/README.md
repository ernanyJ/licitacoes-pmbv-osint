# osint-app (API)

Backend **Bun** + **Elysia** + **Prisma** (PostgreSQL) + **Neo4j** + **Gemini** (opcional).

## Monorepo

Configure `.env` at the **repository root** and follow the main [README](../README.md).

From the repo root:

- `bun run dev:api` — desenvolvimento
- `bun run db:migrate` / `db:migrate:dev` — Prisma

From this directory only: copy the root `.env` here or set `DOTENV_CONFIG_PATH` to the root `.env` (see `.env.example`).
