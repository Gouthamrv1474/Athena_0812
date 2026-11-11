# Integration analysis

Branch under work: `athena-unified-integration` (cut from `athena-governance-flow` @ `43bc45c`).
Analysis date: 2026-11-11. Inputs fetched from `origin`; no source code has been changed yet.

## 1. Where everything forks

All three incoming branches were cut from `87797be` (tip of `athena-dashboards`, the guided demo tour). Our governance branch has 17 commits and 90 files since that point, so each incoming branch is "old base + one feature" and has to be reconciled with our shell, brand and routes.

| Branch | Author | Commits | Size | What it is |
|---|---|---|---|---|
| `Athena_forecast_1111` | Gouthamrv1474 | 1 | 80 files, +2668 / -1296 | Replaces the 5-step forecast flow with a Figma-designed 9-step flow (new `fx` component kit) |
| `scenario-com` | Anjali Mahawar | 2 | 6 files, +1952 / -2 | New `/scenario-comparison` screen, linked from Outputs |
| `review-sk` | sangeeta-kar | 1 | 36 files, +2863 / -142 | New `/review` reviewer workspace (audit trail, structural changes, approvals) plus its own rebrand of the shell |

## 2. What each branch adds

### `Athena_forecast_1111` (Forecast landing / flow)
- **New route shape:** `/forecast/[id]/[step]` with 9 steps in `src/lib/steps.ts`: Setup (scope, launch-lifecycle, sku-pack, market-channel) and Workspace (market-estimation, market-events, market-segmentation, launch-details, demand-revenue). `new` is a valid id.
- **New UI kit:** `src/components/fx/` (`chrome`, `ui`, `form`, `dialog`, 9 screens) and `src/app/figma.css`, which defines a parallel token set (`brand-*`, `ink-*`, `line-*`, `surface-*`, `success-*`, `danger-*`, chart colours) and `font-inter`.
- **Deletes** the old flow: `configuration`, `market`, `penetration`, `pricing`, `outputs` pages and `forecast/*-step.tsx`, `stepper.tsx`, `section.tsx`.
- **Touches shared data:** `FORECASTS[].currentStep` values and `FORECAST_STAGES` slugs renamed; dashboards and `/` re-pointed to `scope`; 24 icon SVGs and 2 wave SVGs under `public/figma/`.
- **Consequence:** the Outputs screen (Forecast / Scenario planning / Simulator / Key insights tabs) no longer exists on this branch.

### `scenario-com` (Scenario comparison)
- New `src/app/scenario-comparison/page.tsx` (wrapped in `AppShell`), `scenario-comparison.tsx` (1194 lines, Recharts), `scenario-comparison-data.ts` (733 lines of illustrative series).
- Edits `outputs-step.tsx` (adds a "Detailed comparison" card and link in the Scenario tab) and the sidebar (activates "Scenario comparison").
- Colours are mostly hard-coded hex (`#004090`, `#003060`, `#5C6B7A`, `#C5D4E8`, `#D8A83C`, ...), not tokens.
- `next.config.ts` adds `allowedDevOrigins` with two LAN IPs (developer-specific).

### `review-sk` (Review)
- New `/review` page (`AppShell` + `ReviewerWorkspace`), `src/components/review/*` (7 components + CSS module), `src/lib/review-data.ts` (900 lines), `review-identity.ts`, `display.ts`, a 569-line node test file, and `docs/review-flow.md`.
- Edits `outputs/page.tsx` + `outputs-step.tsx` (a `?tab=scenarios` deep link; tab renamed "Scenario Comparison"; KPI label fix), `forecast-data.ts` (cycle dates computed from a fixed as-of date, 2031 portfolio total derived, one insight reworded), dashboards (copy, links), persona switcher (adds a "Reviewer" view), sidebar (adds Review).
- **Also rebrands the whole shell**, in conflict with our Sandoz styling: different navy scale (`#0046AD` family), light sidebar, `#f3f0e9` header, a different logo component, `Futura Now`/`Jost` via CSS only (drops `next/font`), removes our `GovernanceProvider`.
- Needs `condition: { not: { path: "*.module.css" } }` in the turbopack CSS rule and `allowImportingTsExtensions` in `tsconfig.json` (functional, keep both).

## 3. Overlap and dry-run merge results

Dry runs used `git merge-tree` against the current branch (nothing written to the working tree).

| Merge into current | Textual conflicts |
|---|---|
| `scenario-com` | 1: `next.config.ts` (trivial: both add a key) |
| `review-sk` | 9: `globals.css`, `layout.tsx`, `app/page.tsx`, `persona/[slug]/page.tsx`, `app-shell.tsx`, `brand-mark.tsx`, `persona-switcher.tsx`, `sidebar-nav.tsx`, `forecast-data.ts` (mostly styling; we keep ours) |
| `Athena_forecast_1111` | 2: modify/delete on `outputs-step.tsx` and `pricing-step.tsx` (our edits there were only "remove `uppercase`") |

Cross-branch overlaps that will conflict once more than one is merged: `outputs-step.tsx` (all three), `sidebar-nav.tsx` (all three), `forecast-data.ts`, `app/page.tsx`, `globals.css`, dashboards (forecast x review), `[id]/layout.tsx` and `outputs/page.tsx` (forecast x review), `next.config.ts` (scenario x review x ours).

Baseline of our branch before any merge: `tsc --noEmit` clean, `npm run test:governance` 34 passed / 0 failed.

## 4. Things that will break silently (no textual conflict)

1. **Dead links to removed routes.** After the forecast merge, these still point at deleted pages: `/forecast/new/configuration` and `/forecast/sdz-ustekinumab/configuration` (`app/page.tsx`, `sidebar-nav.tsx`), `/forecast/{id}/market` (FC CoE dashboard), and `/forecast/{id}/outputs` (accountable, country, governance, region dashboards). Also check `tour-steps.ts` and `persona-data.ts` for step slugs.
2. **Outputs + Scenario + Review are wired together through `outputs-step.tsx`.** Scenario comparison links from the Scenario tab; Review's docs say "Forecast > Outputs > Scenario Comparison". If the forecast branch's deletion wins, both features lose their entry point. See decision D1.
3. **Font variable.** `figma.css` sets `font-inter: var(--font-geist-sans)`. Our root layout loads Jost and no Geist, so forecast screens would fall back to system-ui unless remapped.
4. **Parallel token system.** `figma.css` adds ~70 colour tokens on a different blue (`#1A4F72` family, the *old* Athena navy) which will clash visibly with our Sandoz blue (`#084AB5` / `#00245E`).
5. **Provider/shell loss.** `review-sk`'s `layout.tsx` removes `GovernanceProvider`; a naive "theirs" resolution would break every governance screen.
6. **Auth proxy.** `src/proxy.ts` gates everything except login; new routes are covered automatically, but verify `/review` and `/scenario-comparison` redirect to login when enforced.
7. **Next 16 `cacheComponents`.** `review-sk` uses `searchParams` inside `Suspense` on `/review` and `outputs`. Valid pattern, but `AGENTS.md` warns this Next version differs from training data: read `node_modules/next/dist/docs/` before touching routing/caching code.
8. **Test runners.** `review-data.test.mjs` imports `.ts` directly; our `scripts/run-governance-tests.mjs` bundles with esbuild. Needs a runner entry so both suites run.
9. **Same name, different concept.** Our governance flow has its own review/QA steps and approval state machine; `review-sk`'s Review has its own versions, owner approvals and audit trail (`athena-review-forecast-scope-v1` in localStorage). No code collision, but a reader of the demo will see two "review" concepts. Out of scope to merge; flagged as D3.
11. **The tour is hard-wired to one list.** `tour-context.tsx` imports `TOUR_STEPS` directly (9 persona steps, one sessionStorage key). Standalone per-module walkthroughs and an end-to-end walkthrough need a multi-tour refactor; see PLAN "Product intent".
10. **Developer-specific config.** `allowedDevOrigins` LAN IPs from `scenario-com` should not ship.

## 5. Styling baseline ("our" Sandoz styling)

Source of truth is what is on this branch today:
- Tokens: `navy-*` (500 `#084AB5`, 900 `#00245E`), `gold-*` accents (sand / mustard / cream), shadcn semantic tokens in `globals.css`.
- Typography: Jost via `next/font`, variable `--font-jost`, 1.3 line heights; sentence case (the recent commit removed `uppercase`/tracking on labels).
- Shell: our `AppShell`, `BrandMark` wordmark, `SidebarNav`, `PersonaSwitcher`, plus `GovernanceProvider`.

Rule for all incoming UI: **use tokens, never raw hex; no Geist/Inter; no second palette; no `uppercase` labels.** Functional behaviour of incoming code is preserved; only presentation is changed.

## 6. Decisions needed before execution

| # | Decision | Recommendation |
|---|---|---|
| D1 | The forecast branch deletes Outputs. Keep it? | **Keep** `/forecast/[id]/outputs` as an extra route after Demand & Revenue (static `outputs` wins over dynamic `[step]`), preserving its Scenario / Simulator / Insights tabs and the entry points for scenario-com and review. Taking the new 9-step flow for everything else. |
| D2 | Merge or cherry-pick? | **Merge commits** (real history and authorship), one branch at a time, each followed by a verify gate. Cherry-pick only if a branch turns out to carry unrelated work. |
| D3 | Where does Review live? | **Separate `/review` entry** (sidebar + "Reviewer" persona view) for now; cross-link from governance later. Reconciling it with the governance state machine is a follow-up, not part of this merge. |
| D4 | Merge order | `scenario-com` -> `review-sk` -> `Athena_forecast_1111`. Smallest and cleanest first; the biggest, route-changing branch last so its conflicts are resolved against everything already in. |
| D5 | Old forecast step pages | Delete as the forecast branch does; replace links with the new step slugs (and optional redirects from old slugs). |
