# DataVista

A full-stack CSV analytics dashboard. Upload any CSV file to instantly generate charts, statistical summaries, correlation heatmaps, and data insights.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Recharts, Tailwind CSS v4, Zustand, react-dropzone
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Data processing: csv-parse (Node.js), custom statistical analysis
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/db/src/schema/datasets.ts` — dataset DB schema
- `artifacts/api-server/src/routes/datasets.ts` — CSV upload + analysis endpoints
- `artifacts/api-server/src/lib/csv-analyzer.ts` — statistical computation (mean, median, mode, std, correlation)
- `artifacts/api-server/uploads/` — uploaded CSV files stored here
- `artifacts/datavista/src/pages/` — all frontend pages
- `artifacts/datavista/src/hooks/use-active-dataset.ts` — active dataset state (persisted to localStorage)

## Architecture decisions

- CSV files are stored on disk in `artifacts/api-server/uploads/` and re-parsed on each stats/chart request (no caching). Suitable for moderate file sizes.
- Statistical analysis runs in Node.js using csv-parse — no Python dependency.
- Active dataset is tracked client-side with Zustand + localStorage persistence.
- Chart data is computed server-side and returned as structured JSON for Recharts.
- Upload endpoint uses multer for multipart/form-data handling (not described in OpenAPI since binary schemas cause Zod codegen issues).

## Product

- Dashboard: stat cards (rows, columns, missing %, average, std deviation) + recent uploads list
- Upload: drag-and-drop CSV upload with progress and history
- Data Table: sortable, filterable table preview of dataset rows
- Charts: Line Chart, Bar Chart, Pie Chart, Histogram, Correlation Heatmap (all powered by Recharts)
- Analysis: per-column statistical summary table + Pearson correlation formula
- Settings: manage/delete datasets, set active dataset

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After schema changes in `lib/db/`, run `pnpm run typecheck:libs` before checking artifact typechecks — the lib declarations need to be rebuilt first.
- The upload route uses multer middleware directly and is not described in the OpenAPI spec body (binary schema causes TS errors in api-zod Node.js context).
- Run `pnpm --filter @workspace/db run push` after any schema change before starting the server.
