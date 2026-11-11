# Sandoz Athena

Demo application for the Athena forecasting platform. One app, one URL, several demos that work on their own or as one story.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # governance engine + review data tests
npm run build
```

The app is gated by a shared demo login when `DEMO_USER`, `DEMO_PASSWORD` and `DEMO_SESSION_SECRET` are set (always enforced in production). See `src/proxy.ts` and `src/lib/auth.ts`.

## Demos and routes

Start at **Demos** (`/demos`): each card has a guided walkthrough and an "Open freely" link. A "walkthrough" pill in the header starts the tour for the module you are in.

| Demo | Routes | Notes |
|---|---|---|
| End to end | `/demos` > End to end | One forecast cycle across the modules below |
| Governance flow | `/governance`, `/governance/walkthrough`, `/governance/[id]` | Roles, steps and hand-offs; own in-page walkthrough |
| Forecast creation | `/forecast/[id]/[step]` (9 steps), `/forecast/[id]/outputs` | `id` is a forecast id or `new`. Old step URLs redirect |
| Review | `/review`, `/review?forecast=<id>&version=<n>` | Audit trail, structural changes, owner approval |
| Scenario comparison | `/scenario-comparison`, `/forecast/[id]/outputs?tab=scenarios` | Also `?tab=simulator`, `?tab=insights` |
| Personas | `/persona`, `/persona/[slug]` | Seven roles on one forecast |

Tours are data in `src/lib/tour-steps.ts` (`TOURS`); the provider and panel are in the root layout.

## Styling

Sandoz brand tokens live in `src/app/globals.css` (`navy-*`, `gold-*`, shadcn semantic tokens, Jost). The forecast-flow screens use class names from the Figma export; `src/app/figma.css` maps them onto the same palette. Change colours in `globals.css`. No raw hex in components, no all-caps labels.

## Docs

- `docs/governance-flow/`: governance design notes, decision log, SME open queries
- `docs/review-flow.md`: Review expected behaviour and data model
- `docs/integration/`: how the forecast flow, scenario comparison and review were merged into this branch (`ANALYSIS.md`, `PLAN.md` tracker, `RESULT.md`)

Next.js here is a newer version than most training data: read `node_modules/next/dist/docs/` before changing routing or caching (see `AGENTS.md`).
