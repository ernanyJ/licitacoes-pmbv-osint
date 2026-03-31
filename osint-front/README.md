# osint-front

Interface **React** + **Vite** + **shadcn/ui**.

## Monorepo

See the root [README](../README.md) for Docker, `.env`, and how to run API + UI together.

From the repo root: `bun run dev:ui`. From this folder: `pnpm dev` (API em http://localhost:3000 para o proxy `/api`).

### Componentes shadcn

```bash
npx shadcn@latest add button
```

Importe, por exemplo: `import { Button } from "@/components/ui/button"`.
