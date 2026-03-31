import { Elysia } from "elysia";
import { openapi } from '@elysiajs/openapi'
import { licitationController } from "./modules/licitation";
import { companiesController } from "./modules/companies";
import { contractController } from "./modules/contract";
import { fiscalsController } from "./modules/fiscals";
import { unidadeGestoraController } from "./modules/unidade-gestora";
import { graphController } from "./modules/graph";
import { insightsController } from "./modules/insights";

const app =
  new Elysia()
    .use(openapi())
    .use(licitationController)
    .use(companiesController)
    .use(contractController)
    .use(fiscalsController)
    .use(unidadeGestoraController)
    .use(graphController)
    .use(insightsController)
    .listen(3000);

console.log(
  `🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`
);
