# Integration plan: forecast flow + scenario comparison + review into one app

Branch: `athena-unified-integration`   Base: `athena-governance-flow` @ `43bc45c`
Analysis and rationale: [ANALYSIS.md](ANALYSIS.md)

**Goal.** One application, one URL, one Sandoz-styled shell containing: governance flow (existing), the new 9-step forecast flow, scenario comparison, and review.

**Status:** `Code complete. Remaining: manual browser checks (Phase 4 list), then Phase 5 hand-off (push + PR)` (D1 to D5 accepted as recommended, 2026-11-11; demo architecture below added the same day)

## Product intent: one app, many demos
The three modules were built and delivered separately, so each must keep working **on its own, with its own guided walkthrough**, and also **compose into one end-to-end story** in the same app and the same URL. Concretely:

| Demo | Entry | Shows | Source docs |
|---|---|---|---|
| Governance flow | `/governance` (+ its existing Guided walkthrough) | Roles, steps, hand-offs across Initial / Before L-3 / After L-3 | Memo, Roles guide, Governance Flow v5, WS2 Unified Framework V-4-11 |
| Forecast creation | `/forecast/[id]/scope` | The 9-step create flow | Memo "First Forecast Creation"; WS2 "FC Set up Page", "Standard Input Sheet" |
| Review | `/review` | Country edits queue back to Global; owner approves or rejects; audit trail | Progress Check 21 Oct (country inputs return to Global as a queue, accept / reject), `docs/review-flow.md` |
| Scenario comparison | `/scenario-comparison` | Base vs scenarios by KPI, country, year | Sprint 1-3 package (outputs), `scenario-com` branch |
| Personas | `/persona` (+ existing persona tour) | Seven roles on one forecast | Roles guide |
| **Full lifecycle** (new) | `/demos` -> "End to end" | Create -> countries update -> Global reviews and approves -> compare scenarios -> governance view of the same cycle | Memo lifecycle (create, update before / after L-3) |

Design consequences:
- **Tours become data, not one hard-coded list.** `src/lib/tour-steps.ts` is a single list of 9 persona steps and `tour-context.tsx` reads it directly (route, next/prev, sessionStorage key `athena-persona-tour`). Refactor to `TOURS: Record<tourId, Tour>` with an active `tourId`; keep the existing persona tour untouched as `personas`, and add `forecast`, `review`, `scenarios` tours plus an `end-to-end` tour that chains them. Governance keeps its own in-page walkthrough (`governance/(work)/walkthrough`).
- **A demo hub at `/demos`** lists each demo with a one-line description, who it is for, and "Start walkthrough" / "Open freely" buttons. Each module also gets a "Start walkthrough" entry point on its own landing screen so it can be demoed without the hub.
- **No module may require another to run.** Each tour's first step lands on a route that works from a cold start (seeded data), so any module can be demoed alone. The end-to-end tour only adds transitions between them.
- **Cross-module continuity (kept light):** the same product (e.g. Ustekinumab) and country are used as the thread through forecast, review and comparison, so the story reads as one case. Shared seed IDs only; no new shared back end.
- Reset demo (existing control) must reset every module's local state, including Review's `athena-review-forecast-scope-v1`.

Markers: `[ ]` todo, `[~]` in progress, `[x]` done and verified, `[!]` blocked / needs decision.
Update this file at the end of every task and commit it with the work.

## Ground rules
1. Merge, don't cherry-pick (D2). One branch per phase, each ending with a verify gate.
2. On any conflict in brand, shell or token files, **our Sandoz version wins**; re-apply only the incoming branch's *functional* additions.
3. No raw hex colours, no Inter/Geist, no second palette, sentence case labels (see ANALYSIS section 5).
4. Read the relevant guide in `node_modules/next/dist/docs/` before changing routing, caching or `next.config.ts` (per `AGENTS.md`).
5. Never stage the loose root files (`*.pdf`, `*.xlsx`, `*.docx`, `memo_text.txt`, `roles_text.txt`).
6. Only commit when a phase gate passes.

## Verify gate (run at the end of every phase)
- [ ] `npx tsc --noEmit` clean
- [ ] `npm run lint` no new errors
- [ ] `npm run test:governance` (34 pass baseline), plus review tests once Phase 2 lands
- [ ] `npm run build` succeeds
- [ ] Manual click-through of the routes listed in that phase, desktop and phone width

## Phase 0: Prepare
- [x] Fetch remotes; confirm three branches exist on `origin`
- [x] Create `athena-unified-integration` from `athena-governance-flow`
- [x] Dry-run merges, map overlaps, write ANALYSIS.md and this plan
- [x] Review plan with owner; D1 to D5 accepted as recommended; demo-architecture requirement added (2026-11-11)
- [x] Baseline: `tsc` clean, governance tests 34/34, `npm run build` exit 0 (72 static pages)
- [ ] Baseline screenshots of `/`, `/governance`, `/persona`, `/forecast/sdz-ustekinumab/*` (manual, optional; do before Phase 3 if wanted)
- [x] Read Next docs: with `cacheComponents`, runtime APIs such as `searchParams` must be inside `<Suspense>` (matches `review-sk`'s pattern). Static-over-dynamic segment precedence for `outputs` vs `[step]` to be proven by the Phase 3 build rather than assumed

## Phase 1: Merge `scenario-com`  `DONE` (commit: see log)
Conflicts were `next.config.ts` only.
- [x] `git merge origin/scenario-com`
- [x] `next.config.ts`: kept `devIndicators: false`; dropped `allowedDevOrigins` LAN IPs
- [x] `sidebar-nav.tsx`: our styling kept; "Scenario comparison" link live
- [x] `outputs-step.tsx`: "Detailed comparison" card kept (no `uppercase`)
- [x] Restyled `scenario-comparison.tsx`: ~45 hard-coded hex classes mapped to `navy-*`/`gold-*`/`chart-*`/`border`; chart series now use CSS variables (`--chart-1` current, `navy-800` base, `--chart-5` downside, `--chart-3` upside, `--chart-4` compare). Country flag SVG fills intentionally stay hex.
- [x] Fixed two pre-existing defects in the incoming code that blocked the build/lint: `YearTick` prop types; `set-state-in-effect` (annotated, behaviour unchanged)
- [x] Gate: tsc clean, eslint 0 errors (1 pre-existing unused-var warning in `scenario-comparison-data.ts`), governance tests 34/34, `npm run build` ok, `/scenario-comparison` prerenders
- [ ] **Manual check by owner (not done by agent):** open `/scenario-comparison` in the shell, switch KPI / country / grain; follow the link from Forecast > Outputs > Scenario tab; confirm login redirect when auth is enforced
- Known leftovers for Phase 4: increase/decrease bars now use teal / `--destructive` (no green token exists in the Sandoz palette); sidebar "Forecasts" link still targets `/configuration` (fixed in Phase 3)

## Phase 2: Merge `review-sk`  `DONE`
- [x] `git merge origin/review-sk` (9 conflicts)
- [x] Resolved to ours: `globals.css`, `layout.tsx` (Jost + `GovernanceProvider` kept), `app-shell.tsx`, `brand-mark.tsx`, `persona/[slug]/page.tsx`; deleted `app-shell.module.css` (old dark-navy overrides) and `public/brand/*` (their logo, unused)
- [x] Functional additions re-applied: "Review" sidebar item (sidebar otherwise exactly ours, incl. Analyse/Admin groups); "Reviewer" entry + `useReviewIdentity` in `persona-switcher.tsx` (merged with our governance-actor logic); dashboard KPIs derived from `FORECASTS` (theirs); `CYCLE` now has `asOf` / computed `daysLeft` / done flags, written in our full-date format (`6 November 2026`)
- [x] Kept `next.config.ts` module.css condition and `tsconfig.json` `allowImportingTsExtensions`
- [x] Restyled review UI: `review-workspace.module.css` now uses our tokens (own palette, Arial and forced font sizes removed); avatar hex -> tokens; `uppercase` removed
- [x] Tests: `npm run test:review` (46/46) added; `npm test` runs governance + review. Test expectation for `CYCLE.asOf` updated to our date format
- [x] Gate: tsc clean, eslint 0 errors, governance 34/34, review 46/46, `npm run build` ok (`/review`, `/scenario-comparison` present)
- [ ] **Manual check by owner:** `/review`, `/review?forecast=<id>`, version selector, persona switcher "Reviewer", `/governance` still works, sidebar looks like before plus "Review"
- **Carry into Phase 3 (these touch the old forecast steps the forecast branch replaces):**
  - `forecast/[id]/layout.tsx` now wraps children in `ModelDataBoundary` (shows "Model data not loaded" for products without datasets, except on `/configuration`). Decide how it applies to the new step routes (probably: allow `scope` step, boundary on the rest).
  - Old `stepper.tsx` final CTA changed to "Review & submit" -> `/review?forecast=<id>&tab=approval#review-approval`. Re-create this hand-off from the last new step (Demand & Revenue) or Outputs.
  - `configuration-form.tsx` now reads the forecast by `useParams`; the new `scope` screen should prefill from `getForecast(id)` the same way.
  - `outputs/page.tsx` has the `?tab=scenarios` Suspense wrapper; keep it (D1).
  - `/review` links assume forecast ids from `FORECASTS`; check `review-data.ts` forecast ids vs new step routes.

## Phase 3: Merge `Athena_forecast_1111`  `DONE` (manual visual check pending)
- [x] `git merge origin/Athena_forecast_1111` (7 conflicts: layout, sidebar, 5 modify/delete)
- [x] Accepted deletions: `pricing-step`, `configuration-form`, `stepper`. Restored `section.tsx` (Outputs still uses it)
- [x] D1 applied: `/forecast/[id]/outputs` kept alongside `[id]/[step]` (build proves static route wins). It now has its own header (breadcrumb, title, status), `generateStaticParams`, `?tab=scenarios` Suspense logic, `ModelDataBoundary` (simplified), "Back to Demand & Revenue" and "Review & submit" -> `/review?forecast=<id>&tab=approval#review-approval`
- [x] Last workspace step (Demand & Revenue) now goes to Outputs ("Save & View Outputs") instead of `/`
- [x] `[id]/layout.tsx` = `AppShell` only (screens draw their own chrome); old `ModelDataBoundary` wrap on every step dropped
- [x] Links: sidebar Forecasts -> `/scope` (Review item kept); review "Open Forecast" -> `/scope`; scenario-comparison driver links -> `market-estimation` / `launch-details` / `demand-revenue`; dashboards already updated by the branch
- [x] `next.config.ts` `redirects()` from old slugs `configuration|market|penetration|pricing` to new steps (temporary 307)
- [x] Review module labels now follow the new step names via `MODULE_STEP` map in `review-data.ts` (data keys unchanged); test expectation updated
- [x] **Restyle:** `figma.css` rewritten as a token layer resolving to the Sandoz palette (documented mapping inside the file); `font-inter` -> Jost stack; teal replaces green for success; `uppercase` and wide tracking removed; two stray hex colours -> `navy-600`; 15 Figma icon SVGs recoloured (blue -> navy, red -> `--destructive`). `fx` already used our shadcn Button/Input/Card.
- [x] Gate: tsc clean, eslint 0 errors, governance 34/34, review 46/46, `npm run build` ok
- [ ] **Manual check by owner:** walk `/forecast/sdz-ustekinumab/scope` through all 9 steps and Outputs; `/forecast/new/scope` -> Create Forecast; old URL `/forecast/sdz-ustekinumab/configuration` redirects; phone width (step rail); dialogs
- Known leftovers (Phase 4): `fx/ui.tsx` still wraps some shadcn pieces with extra classes (fine); step screens contain placeholder strings from the design (e.g. `SANITY-2026-CA01`, `v2.4 Draft`); the old mobile "Steps drawer" from the governance branch is not used by the new step rail; `ink-400`/`ink-600` are derived neutrals (not in brand palette)

## Phase 4: Unify and polish  `IN PROGRESS` (demo architecture done; polish items open)
Demo architecture (done, committed):
- [x] **Multi-tour refactor.** `src/lib/tour-steps.ts` now exports `TOURS` (`personas`, `forecast`, `review`, `scenarios`, `end-to-end`), `TOUR_LIST`, `tourForPath`. The persona tour content is unchanged. `tour-context.tsx` takes `start(tourId)`; one storage key `athena-tour` (`TOUR_STORAGE_KEY`); kicker auto-fills as "<tour> · Step i of n".
- [x] `TourProvider` + `TourPanel` moved to the **root layout** (removed from persona and governance layouts) so a walkthrough can cross module routes.
- [x] Header pill (`tour-status-pill.tsx`): "<Module> walkthrough" on persona / forecast / review / scenario-comparison routes, plus a "Demos" link everywhere. Governance keeps its own in-page walkthrough.
- [x] **`/demos` hub** (`src/app/demos/page.tsx`, `src/components/tour/demo-cards.tsx`): card per demo with "Start walkthrough" and "Open freely"; governance card links to `/governance/walkthrough`. Sidebar item "Demos".
- [x] Tours written: `forecast` (10 stops: 9 steps + outputs), `review` (3), `scenarios` (2), `end-to-end` (6: create, build inputs, governance walkthrough, review, scenarios, personas). Copy follows the memo / Roles guide / Progress Check wording; talking points avoid screen-specific numbers.
- [x] **Reset demo** now also clears the tour key and Review state (`REVIEW_STORAGE_KEY = athena-review-forecast-scope-v2`, exported from `review-identity.ts`; note: earlier docs said `-v1`) and notifies the Review workspace.
- [x] `[id]/[step]/page.tsx`: `params` read moved inside `<Suspense>` (dev showed an instant-navigation error; build re-verified, dev re-check not re-run)
- [x] Gate: tsc clean, eslint 0 errors, governance 34/34, review 46/46, build ok. Smoke test (dev server, auth blanked): `/demos`, all forecast steps incl. `new`, outputs (+`?tab=scenarios`, denosumab shows "Model data not loaded"), `/review`, `/review?forecast=...`, `/scenario-comparison`, `/governance`, `/persona`, `/` all 200 with expected content. Production build: all routes redirect to login (auth enforced) and old step URLs redirect to new ones.

Polish items (open):
- [ ] **Manual: run each tour in a browser** (Demos > each card): panel text fits on phone, each stop lands on the right route, Back/Next across modules, Finish; confirm `/review?forecast=...` stops show the right content
- [ ] Manual: each demo cold and alone (fresh browser, no prior state); Reset demo clears Review edits
- [x] Sidebar: Simulator and Key insights now link to Outputs tabs (`?tab=simulator|insights`, all four tabs supported)
- [ ] Visual consistency check across `/`, `/governance`, `/persona/*`, forecast steps, outputs, scenario comparison, review (headers, buttons, tables, spacing); phone width on all new screens
- [x] Design placeholders replaced (header tag = cycle name, version tag = forecast status, `new` fallback title)
- [x] grep audit: scenario hex and inline Futura font removed; remaining hex are country-flag fills and the governance branch's own files; only `brand-mark.tsx` (our wordmark) uses `uppercase`
- [x] No drawer code left in `src` (nothing to remove; the new step rail replaced it). Mobile step rail on phones still needs the manual phone check
- [x] `README.md` rewritten (routes, demos, styling); `docs/integration/RESULT.md` written
- [ ] Final gate; set Status to `DONE`

## Phase 5: Hand-off
- [ ] Push `athena-unified-integration`; open PR into `athena-governance-flow` (or `main`, owner's call)
- [ ] Tell the three authors what was changed in their areas (restyle, route changes)
- [ ] Follow-ups logged, not done here: reconcile Review with the governance state machine (D3); wire forecast inputs to Review adapters (`recordAssumptionChange` etc.); real data/back end

## Risks and mitigations
| Risk | Mitigation |
|---|---|
| Restyling the 9-screen `fx` kit is the largest piece of work | Do it as a mapping table first (old token -> new token), apply mechanically, then eyeball |
| Silent link rot after route changes | Link audit step in Phase 3 and a final grep in Phase 4; redirects for old slugs |
| Lost governance provider or brand on a bad conflict resolution | Phase 2 explicitly resolves shell files to ours; gate runs governance tests and clicks `/governance` |
| Next 16 caching behaviour differs from expectations | Doc read in Phase 0; `npm run build` in every gate catches prerender errors |
| Authors keep pushing to their branches | Re-fetch and diff `origin/<branch>` against what was merged before Phase 3; merge any new commits first |

## Progress log
| Date | Phase | Note |
|---|---|---|
| 2026-11-11 | 0 | Branch created, analysis and plan written; awaiting review |
| 2026-11-11 | 4 | polish: sidebar links, placeholders, grep audit, README, RESULT.md; remaining items are manual browser checks |
| 2026-11-11 | 4 | multi-tour refactor, /demos hub, 4 new tours, reset covers Review; smoke-tested; gate green |
| 2026-11-11 | 3 | forecast flow merged, Outputs kept, fx restyled to Sandoz tokens, redirects added; gate green |
| 2026-11-11 | 2 | review-sk merged, restyled to Sandoz tokens; `npm test` added; gate green |
| 2026-11-11 | 1 | scenario-com merged and restyled; gate green |
| 2026-11-11 | 0 | Plan approved; added demo architecture (standalone tours + `/demos` + end-to-end); baseline gate green; ready for Phase 1 |
