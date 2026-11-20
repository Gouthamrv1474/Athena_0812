# Governance flow: design notes and decision log

Branch: `athena-governance-flow`. Source materials: `Sandoz_Athena_Governance_Flow_v5.xlsx` (sheet "Skeletal Flow" is drawn shapes; `Governance Flow.pdf` is its rendering).

## What was built

| Area | Where |
|---|---|
| Flow as data (phases, 7 role lanes, steps, actions, edges) | `src/lib/governance/flow.ts` |
| State machine (pure functions, JSON-serialisable) | `src/lib/governance/engine.ts` |
| Demo seed (built by replaying real actions) | `src/lib/governance/seed.ts` |
| SME answers and follow-ups | `src/lib/governance/open-queries.ts`, `docs/governance-flow/open-queries.md` |
| Project profile overlay (CCO Platform and Product Source) (empty, wired end to end) | `src/lib/governance/project-profile.ts` |
| Client store (React context + localStorage) | `src/components/governance/governance-store.tsx` |
| Guided walkthrough (cross-persona story: full lifecycle, 31 beats, or After L-3 only, 16 beats) | `src/lib/governance/walkthrough.ts`, `src/components/governance/workspace/story.tsx`, `/governance/walkthrough` |
| Task screens (one per flow step) | `src/components/governance/screens/` (`after.tsx`, `initial-before.tsx`, `shared.tsx`, `kit.tsx`, `index.tsx` registry); data and rules in `assumptions.ts`, `step-rules.ts` |
| Full-screen workspace (rail, persona bar, task guide, handoff, story mode) | `src/components/governance/workspace/` (`workspace.tsx`, `shell.tsx`, `rail.tsx`, `guide.tsx`, `views.tsx`, `story.tsx`) |
| Pages | `/governance` (forecast cases, work list), `/governance/[id]` (workspace, no app sidebar), `/governance/walkthrough` (full-screen story), `/governance/flow` (flowchart as a map), `/governance/case-log`, `/governance/open-queries` |

To change the flow, edit `flow.ts`. The diagram, the engine and the task queues all read from it.

## Key modelling choices

- **Persona = who you are; platform role = the hat you hold on a forecast.** `rolesFor(actor, lifecycle)` maps personas to roles. Example: the Forecast Owner persona also holds Assumption Reviewer before L-3; Region holds it after L-3 (step A0).
- **Country persona is split into Editor Lead and Co-lead** in the "Acting as" selector so Q8 can be shown.
- **Cycle model.** Each forecast has a lifecycle (Initial â†’ Before L-3 â†’ After L-3) and runs update cycles. A cycle ends at idle; "Request forecast update" starts B1 or A1. "Mark L-3 reached" (A0) is done between cycles.
- **Versions.** SANITY steps (I7, B8, A12a) run automatically and bump the version. Confirm-as-is (B3, A2) ends the cycle without a new version. Only the version goes to SANITY (Q7).
- **Deadlines.** A4 sets the due date. A demo clock (+1 / +3 days) fires D-3/D-2/D-1 reminders and the D+1 escalation, with the audit-log fields from the SME detail flow.
- **Handshake.** A11/A12 are two buttons, each needs a rationale. Both confirmations move the case to A12a. Alignment itself stays offline.
- **Screens, not a chart.** Each step has a working screen (forms, tables, checks, review, handshake). A step can only move on when its screen is valid (`blockers()` in `step-rules.ts`, enforced in the engine as well as the UI). "Fill with demo data" fills a screen with sample data.
- **Shared file.** Country submissions (A7) are per-country proposals with evidence. Region reviews each (A9); on push (A12a) accepted ones become country overrides in the new version and change 2031 net sales (illustrative sensitivities in `assumptions.ts`).
- **Global challenge** is available at any active step and is logged without moving the case (decision 2).

## Decision log (so we can go back)

| # | Decision | Reason | How to revert |
|---|---|---|---|
| D1 | Governance Board persona is **disabled**, not removed (greyed in the switcher and persona overview, banner on its page, `disabledReason` in `persona-data.ts`). | Not in the SME flow; you asked to keep it hidden/disabled. | Delete `disabledReason` on that persona. |
| D2 | Open queries default so the demo runs end to end; Q1/Q5/Q8 toggle live. | Your choice. | Defaults in `DEFAULT_SETTINGS` (`engine.ts`). |
| D3 | **Partial acceptance (A9): strict SME flow in the governance engine (accept / reject only).** The earlier partial-acceptance feature on the Region dashboard (21 Oct call) is untouched. | The SME chart only has accept / reject at A9; no preference given. Existing work not removed. | Extend A9 actions in `flow.ts`; port the item list from `region-dashboard.tsx`. |
| D4 | CCO Platform and Product Source picker included with **no overrides**. Names as in the workbook (Q2). Demo profiles assigned per forecast in `seed.ts`. | Gives SMEs something to react to. | Add rows to `PROFILE_OVERRIDES` when they fill the sheets. |
| D5 | Existing persona dashboards **not rewritten**. A "Governance flow, your tasks" card sits on top of each persona page. | Lower risk; old dashboards stay as the memo-era view. | Remove `<GovernanceTasks />` from `persona/[slug]/page.tsx`. |
| D6 | Threshold-based content in the Region / Owner / Board dashboards **left as is** for now (SMEs removed thresholds from the flow). | Avoid large silent edits to earlier work. | Needs a follow-up pass. |
| D7 | Demo state lives in browser localStorage (`athena-governance-v1`). Clear it to reset. | No backend. | n/a |

## Known follow-ups

- Reconcile threshold / escalation content on the persona dashboards with the SME flow (D6).
- CCO Platform and Product Source exceptions once the SME sheets are filled.
- Real role assignment from SANITY (per the 21 Oct call, role groups are Sandoz-owned).
- Governance Board step, once the SMEs define Q5.

## Sharing the demo

- Live: https://sandoz-athena.vercel.app (Vercel project `sandoz-athena`, deployed from the CLI with `vercel deploy --prod`).
- Login is a shared username/password gate (`src/proxy.ts`, `src/lib/auth.ts`). Credentials are the Vercel production env vars `DEMO_USER`, `DEMO_PASSWORD`, `DEMO_SESSION_SECRET`; they are not in the repo. To change the password: `vercel env rm DEMO_PASSWORD production`, `vercel env add DEMO_PASSWORD production`, then redeploy. Locally the same variables live in `.env.local` (git-ignored); with them unset, local dev is open. <!-- pragma: allowlist secret -->
- "Reset demo" (header) puts every forecast back to its starting step for that browser.
- Shareable PDF of the open queries: not stored in the repo. Render it from `governance-open-queries.html` with headless Chrome when needed.
- The Sandoz source documents are excluded from deploys by `.vercelignore`.

## Brand

The app follows the Sandoz colour and typography guidelines (the two guideline images in the repo root).

- Colours: `navy-*` is the Sandoz blue family (500 Sandoz Blue, 900 Dark Blue, 400 Medium Blue); `gold-*` holds the supporting accents (sand, mustard, cream). Tokens are in `src/app/globals.css`.
- Typeface: Jost, the guideline's recommended free alternative to Futura Now (`src/app/layout.tsx`). Swap in Futura Now by changing the font variable once licensed.
- Wordmark: `SandozLogo` / `SandozLockup` in `src/components/layout/brand-mark.tsx`: white on blue, dark blue on white or sand.
- No all-caps text, 130% leading and -10 tracking; dates written in full in the governance flow.
- Lane colours use the approved pairings (white on blue, teal and brown; dark blue on mustard, light blue, sand and grey).
- Not yet done: the older persona dashboards still show short dates ("Nov 14") and bullet lists; the guideline prefers full dates and en-dash lists.

## WS5 demo elements (AI outputs and failure states)

- `AiSummary` (`screens/shared.tsx`) shows an AI-generated summary with confidence, sources and a human accept step. It is template-generated, not a model.
- The "AI services" Normal / Degraded toggle in the workspace header sets `ai` on every case (`setAiMode` in `engine.ts`), shows a banner, marks summaries stale, logs the incident and requires Forecast Owner acknowledgement at I6 / B7 before a degraded-mode version is approved.
- Degraded-mode acknowledgement applies at the Owner decisions (I6 / B7) and at Global's confirmation in the handshake (A11).
- Probabilistic outputs are shown as a fan chart (P50 with P25â€“P75 and P10â€“P90 bands) and a P10 / P50 / P90 table. The multipliers are illustrative, not a model.

## Housekeeping

- Demo reset also restarts the walkthrough (`epoch` in the governance store).
- Older persona dashboards now use full dates and en-dash lists. Their threshold figures (5%, $50M, 15 days) are labelled illustrative / memo draft, because the SMEs removed thresholds from the flow for now.
- Saved demo state is versioned (`athena-governance-v3`) and shape-checked; older or corrupt saves are discarded in favour of the seed.

## Testing

- `npm run test:governance` runs 28 engine tests: permissions at every step, validation, reject loops, confirm-as-is, L-3 handover, Global challenge, open-query toggles (Q1, Q5, Q8), deadlines and escalation, the shared file and version maths, QA checks, the case log, AI degraded mode, both walkthrough modes, and immutability / JSON round-tripping.
- Browser end-to-end checks (login, every route, persona pages, resets, case log, clock, handshake, mobile width, corrupt saved state, the demo tour) were run against a production build using puppeteer-core; those scripts are not in the repo.
- Known limits: on a phone-width screen the step rail opens from a Steps button; the Governance Board persona is intentionally disabled.

## Workbook V-4-11 update

The SMEs answered the open queries and revised the flow in `WS2 - Unified Framework_V-4-11.xlsx`. What changed in the app:

- **Terminology (Q2):** "archetype" is gone; a project has a **CCO Platform** (Biosimilars, GLP-1, Generics and AI) and a **Product Source** (In-house, BD). Code: `src/lib/governance/project-profile.ts` (the file name is historical).
- **Flow (`flow.ts`):** steps renumbered to match the SME step list. A4a *Notify Countries* is automatic; A7 *Country SME inputs* and A8 *Country edits assumptions* replace Editor Lead shares / Co-leads update / push; publish and archive are separate automatic steps (`effect: "publish" | "archive" | "notify"`).
- **Q1:** `Deadline` carries `requestedBy` / `requestedDays` / `agreedBy`; `overrideDeadline` lets the Forecast Owner negotiate. **Q5:** the last-say / escalation code is removed; `recordNotAligned` logs that alignment is pending. **Q7:** `VersionRecord.scenarios`, `aligned`, `archivedDay`. **Q4:** `GovCase.regionOwned`. **Q9:** case-log `direct` flag for the US and Canada.
- **Q8 is still open** and remains the only toggle (`GovSettings.q8`).
- Saved demo state key bumped to `athena-governance-v4`.
- Open queries live in `src/lib/governance/open-queries.ts` (answers and follow-ups), `docs/governance-flow/open-queries.md` and the PDF.
- Interpretation calls where the flowchart tab and the step list disagree are the follow-ups N1–N7.
