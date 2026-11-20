# Review: expected behaviour

Review is built only from the **Forecasts tab**: the four Setup pages and the five Workspace pages. Anything that is not on those pages is not in Review.

## Versions
Version 1 is the forecast as loaded. Team iterations 1.1, 1.2 ... derive from Version 1; Review compares them with Version 1. When the Approver approves one it becomes Version 2 (later iterations 2.1, 2.2 ...). Review has no "Save as new version" control; iterations are created in the Forecast workflow (`createReviewIteration` is the adapter). Scenario Comparison compares approved versions, not working iterations.

## Page structure (`/review?forecast=<id>`)
1. **Scope**: what never changes: Project ID, Forecast name, Molecule / Product, Therapy area (Setup values).
2. **Structural changes**: every field of the four Setup pages (Scope Configuration, Launch & Lifecycle Configuration, Volume and SKU Details, Market & Channel Segmentation) compared with Version 1. Changed items first (Version 1 value, this version's value, Added / Removed / Modified) with audit records (editor, time, rationale, Approver decision); unchanged items collapsed. SKUs and segmentation options that were added or removed are rows of their own. A last card covers Workspace selections: Market Estimation methodology (Epidemiology / Volume), SKU Split (No / Yes), Revenue methodology, and Market Events categories added or removed.
3. **Parameters**: the input tables of the five Workspace pages, in Forecast order (Market Estimation, Market Events, Market Segmentation, Launch Details, Demand & Revenue Estimation), then an Outputs card. Each table shows every row and all 24 periods (Jan 2026 to Dec 2027, from the Forecast Start Date and the page's month range), or 2026 to 2033 for the Volume view. Edited cells show the latest value and the loaded one. Directly beneath each table is its edit history by row, oldest first: previous to new value, period, editor, time, rationale, and Current / Superseded / Partly superseded.
4. **Workflow history** and **Submit / Approver approval**.

## Rules
- Every edit is its own event; the latest edit is the current value (`replayTable`). Earlier edits stay.
- Configuration decides tables: Epidemiology shows DX Rate, TX Rate, Eligibility %, Dosage (In Mg), DOT, Compliance (%); Volume shows Custom YOY Growth (%) (statistical models and the baseline are calculated, not inputs). Segmentation tables follow the options ticked in Setup. SKU Split = Yes gives one table per Setup SKU. Edits to a table that the configuration no longer uses stay in the history.
- Any team member can submit; submission preserves the version. Only the Approver approves or rejects (items, then the version); a rejection needs a reason. Approval does not publish or send to SANITY. No validation warnings.
- Project ID, molecule and therapy area cannot be changed (`recordStructuralChange` rejects them).

## Data and integration
- `src/lib/setup-config.ts` copies fields, options and defaults from the Setup screens; `src/lib/review-model.ts` builds the Workspace tables, replays edits and holds the workflow. Both are illustrative: the Forecast screens are static and do not write to Review.
- Stored in this browser only under `athena-review-forecast-tab-v1`; earlier Review keys are left untouched. The demo person selector does not enforce permissions.
- Launch Details restates the Launch & Lifecycle setup values (LoE date, Sandoz launch date, OoE, competition). SKU-split tables use the Setup SKUs rather than the Workspace pages' placeholder SKU names. The Workspace pages' own default values (35 %, $ 1000, Event Name n, 2021-01-30) are used as loaded. The pages' month labels (Jan to Jul 2021) are placeholders, so Review uses 2026 to 2027.
- Not connected: Forecast input controls to Review, a server, authentication, the calculation engine.
