# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

The repo root is `athena-unified-integration/` (the parent `athena/` folder only holds it). See `README.md` for the demo/route table and styling rules.

## Commands

```bash
npm run dev               # http://localhost:3000
npm run build
npm run lint
npm test                  # test:governance + test:review
npm run test:governance   # esbuild-bundles scripts/test-governance.ts (resolves "@/..." alias) and runs it with node
npm run test:review       # node --test on src/lib/{review-model,results-data,forecast-rules}.test.mjs
node --test src/lib/forecast-rules.test.mjs   # single test file
```

## Next.js version

This is a newer Next.js (16.x, React 19.3) than most training data. `AGENTS.md` requires reading `node_modules/next/dist/docs/` before changing routing/caching. Notable config in `next.config.ts`: `cacheComponents`, `partialPrefetching`, Turbopack with `@tailwindcss/turbopack` for CSS, and the middleware file is `src/proxy.ts` (exports `proxy`, not `middleware`).

## Architecture

- **One app, several independent demos** (governance, forecast creation, review, scenario comparison, personas) that also chain into one "end to end" story. Routes live in `src/app/`; the demo hub is `/demos`.
- **No backend or DB.** Data is static modules in `src/lib/` (`forecast-data`, `results-data`, `scenario-comparison-data`, `persona-data`, `kpi-portfolio-data`, ...). Cross-screen state is in-memory (e.g. `src/lib/edit-store.ts`: a `useSyncExternalStore` store where Create Forecast input-sheet edits feed Results via a yearly factor; lost on reload).
- **Pure rules separate from React** so `node --test` can run them: `forecast-rules.ts`, `review-model.ts`, `results-data.ts`, and the governance engine in `src/lib/governance/` (`engine.ts`, `flow.ts`, `gating-matrix.ts`, `step-rules.ts`, `seed.ts`). Keep these free of React/`@/` imports in files covered by `test:review` (plain `.mjs` tests import them directly); `@/` imports are only OK for the esbuild-bundled governance test.
- **Forecast flow**: `/forecast/[id]/[step]` with 9 steps defined in `src/lib/steps.ts`; `id` is a forecast id or `new`. Old step URLs are redirected in `next.config.ts`. The forecast window (start → launch + 10 years, whole calendar years) comes from `forecastWindow()` in `forecast-rules.ts`.
- **Guided tours** are data in `src/lib/tour-steps.ts` (`TOURS`); provider/panel mounted in the root layout (`src/components/tour`).
- **Auth**: shared demo login gated by `DEMO_USER`, `DEMO_PASSWORD`, `DEMO_SESSION_SECRET`; enforced always in production, optional in dev. Logic in `src/lib/auth.ts`, enforcement in `src/proxy.ts`, endpoints in `src/app/api/login|logout`.
- **Styling**: tokens in `src/app/globals.css`; Figma-export class names in `src/app/figma.css` map onto the same palette. No raw hex in components, no all-caps labels. UI primitives in `src/components/ui` (shadcn + `@base-ui/react`).
- Code marked `ponytail:` comments are deliberate shortcuts with a stated upgrade path; don't "fix" them unprompted.

## Docs

`docs/governance-flow/` (design notes, decisions, SME open queries), `docs/review-flow.md` (Review behaviour/data model), `docs/integration/` (how the modules were merged: `ANALYSIS.md`, `PLAN.md`, `RESULT.md`).
