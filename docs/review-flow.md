# Review: expected behaviour

Source: the manager feedback session with Sangeeta (initial forecast created, then updated collaboratively by country, regional and CoE stakeholders), building on the earlier Sekhar Raghupati / Anjali Mahawar transcript. Review uses the existing Athena application UI.

## Purpose

Review shows how an **existing forecast evolved during the current update**. It is the team's working history, not a comparison of approved versions.

1. Load an existing forecast with its scope and prepopulated assumptions.
2. Team members iteratively update the same working forecast through the Forecast input flow. Every edit records editor, timestamp, table, market and period, previous value, new value and rationale.
3. Review shows the forecast context first, then each input table with its edit history directly beneath it (one page, no Preview / Changed assumptions tabs).
4. **The latest edit is the current working value.** Earlier edits are never merged or erased: 11,000 → 12,000 → 13,000 shows 13,000 in the table and all three events in the history. `replayTable` in `src/lib/review-data.ts` derives table values by replaying events oldest first.
5. Once the team is aligned, any team member submits the working version. Only the Forecast Owner approves or rejects (a rejection needs a reason). Approval creates the next approved forecast version.
6. **Scenario Comparison** (Forecast > Outputs > Scenario Comparison) compares approved versions. It is separate from this audit trail.

## Page structure (`/review?forecast=<id>`)

1. Version status, version and demo-person selectors, on-page navigation.
2. **Forecast scope**: only the five fixed attributes (product name, molecule, therapy area, indication, workstream) plus the version lineage ("Version 1.2 is derived from Version 1.1, Base: Version 1").
3. **Structural changes**, grouped by category: Markets & geography, Forecast setup (program stage, horizon, scenarios), Methodology (market estimation approach, pricing method), Market events (added / removed / modified), Channel split & segmentation (added / removed). Everything except the five fixed attributes is structural. Each change shows before and after, who, when and why, with Owner approve / reject. Categories with no change say so.
4. **Changed parameters** (a "Changed parameters only" filter, on by default), in Forecast step order with Forecast section names: Market Estimation (Baseline market, Market events, Channel split), Penetration (Launch, Penetration), Pricing & GTN (Gross-to-net inputs). Each table shows every period (historical 2023–2025, forecast 2026–2031), highlights edited cells with the value loaded at the start of the update, then lists each edit event with editor, time, previous → new value, period and rationale. Search, collapsible sections and horizontally scrollable tables with sticky market column.
5. A separate **Activity log** tab (input edits, structural changes, notes, decisions). Submit / Owner approval sits below both tabs. There is no outcome preview in Review.

## Version numbering

The Base is Version 1. Team iterations are 1.1, 1.2, 1.3 … until the Forecast Owner approves one; that approved version becomes Version 2, and later iterations are 2.1, 2.2 … Display numbers come from `versionLabels`; the stored `number` is only an ordering key. `derivedFromVersion` gives the parent: the Base or last approved whole-number version. Selecting 1.2 shows every structural and input change since that parent (cumulative across 1.1 and 1.2).

## Data model (`src/lib/review-data.ts`)

- `ReviewForecast.scope` and `baseModel` describe the configured scope and tables; seeds follow the Forecast data (markets, channels, launch, pricing). Methodology (Epidemiology-based) and pricing method (Originator benchmark / Cost plus) decide which tables exist.
- `ReviewAuditEntry.cells` holds every period an edit touched (`year`..`yearTo`), with before/after.
- `StructuralChange` is an append-only record for scope and structure: product category, program stage, horizon and scenarios changed; market added / removed / made primary / re-mapped; market estimation approach and pricing method changed; event added / removed / modified; channel added / removed. `structuralNature` classes each as added, removed or modified, and `versionScope` applies them to the loaded scope.
- Owner decisions cover input tables **and** structural changes; version approval needs every one approved.
- Adapters for the Forecast flow: `recordAssumptionChange`, `recordStructuralChange`, `createReviewIteration`. They are not yet called by the Forecast input controls.

## Integration boundary

- Data is illustrative and stored in this browser only (`athena-review-forecast-scope-v1`). Earlier keys are left untouched.
- There is no shared server, authentication or production calculation engine. The demo person selector is not access control.
- Review has no "Save as new version" action; versions are created in the Forecast / update workflow.
- Model validation is deferred: no validation warnings or blockers in Review.

## Alignment with the Forecast screens

The example data uses only fields the Forecast pages have, with the Forecast's names and values:

- Configuration: fixed attributes are product name, molecule, therapy area, indication and workstream. Product category (Biosimilar, Generic, GLP, Anti-infective), program stage (Initial, L-3, After L-3), horizon (5, 6 or 10 years from launch), scenarios and the geography mapping (clusters Direct market, EUR, Cluster 1, Cluster 2, Scale-up of EU5) are structural.
- Market Estimation: the epidemiology funnel (total population, prevalence, moderate-to-severe, diagnosed and treated, biologic-eligible), market events (each event has a Year and a Volume impact parameter; adding or removing an event is structural) and the channel split (Retail, Hospital, Tender, Non-tender; shares total 100%).
- Penetration: launch date, penetration methodology and the Sandoz share of molecule volume by year since launch (the Base follows the OOE curve).
- Pricing & GTN: originator price, biosimilar discount vs. originator, SDZ rebates and COGS per unit; cost-plus forecasts use COGS per unit and target gross margin. Prices are in USD, as on the Forecast pages.

Not modelled: dosage, duration of treatment, compliance, SKU splits, order of entry, competition scenario, loss-of-exclusivity date and event start/TTP are not Forecast inputs and are not shown. The Forecast pages are not yet connected to Review, so they still show one static state of the forecast rather than a selected version.

## New entrants and layout

- A market, event or channel added in a version is a new entrant. Its values are set as part of adding it, are shown as new, and cannot be modified in the same version (`recordAssumptionChange` rejects it; seed data has no such edits). Only markets, events and channels that already existed are compared with the parent version.
- Market events are shown as one card per event, with Year and Volume impact side by side. Their parameters (values, edit history, notes, Owner decisions) are inside the card.
- A sticky section bar (Scope, Structural changes, Changed parameters, Submit / approve) highlights the section being read, and **Expand all / Collapse all** opens or closes every dropdown on the page: structural categories, parameter sections, parameters and event cards.

## Overlapping edits

Edits to the same market(s) with overlapping periods are split into one box per market and stretch of periods, each with its own 1, 2, 3 sequence. For Italy prevalence (edit 1 for 2027–2031, edit 2 for 2029–2031) there is an "Italy · 2027–2028" box with edit 1, and an "Italy · 2029–2031" box with edit 1 (marked "Replaced by edit 2", "Edit made for 2027–2031") and edit 2 ("Latest"). The Activity log keeps one entry per edit and marks a partly replaced edit as "Latest for 2027–2028 · replaced for 2029–2031 by edit 2".
