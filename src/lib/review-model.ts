import { WORKSPACE_STEPS } from "./steps.ts";
import {
  applySetupChanges, BASE_EVENTS, baseSetup, eventName, CONFIG_OPTIONS, fieldActive, fieldDef, IDENTITY_FIELD_IDS, multiOption, NONE, setupPageLabel, SEGMENT_GROUPS,
  type SetupState,
} from "./setup-config.ts";

// Review model. Everything here comes from the Forecast tab: the four Setup pages (setup-config.ts) and the five Workspace pages
// (Market Estimation, Market Events, Launch Details, Demand Estimation, Revenue Estimation).
// Illustrative example data. Nothing is connected to the Forecast screens, a server or the production calculation engine.

export const REVIEW_STORAGE_KEY = "athena-review-forecast-tab-v4";

// ---------- Tables: what each Workspace page holds ----------
export const MONTHS_2026_2027 = Array.from({ length: 24 }, (_, i) => `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][i % 12]} ${2026 + Math.floor(i / 12)}`);
export const VOLUME_YEARS = ["2026", "2027", "2028", "2029", "2030", "2031", "2032", "2033"];
export type StepSlug = "market-estimation" | "market-events" | "launch-details" | "demand" | "revenue";
export const REVIEW_STEPS: { slug: StepSlug; label: string }[] = WORKSPACE_STEPS.map((step) => ({ slug: step.slug as StepSlug, label: step.label }));
export const stepLabel = (slug: string) => REVIEW_STEPS.find((step) => step.slug === slug)?.label ?? slug;

export type TableRow = { id: string; label: string; base: string[] };
export type TableDef = {
  id: string; step: StepSlug; title: string; note?: string; columns: string[]; rows: TableRow[];
  /** What the columns are when they are not periods (Market Events: one column per event), and what the rows are called. */
  columnNoun?: string; rowHeader?: string;
  /** Columns that did not exist in Version 1 (events added in this version). */
  newColumns?: string[];
};
const slug = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const fill = (value: string, count = 24) => Array(count).fill(value);

/**
 * The input tables that exist under a configuration. Rows, values and labels follow the Forecast pages; the selections decide which tables apply:
 * Market Estimation methodology (Epidemiology or Volume), the segmentation options ticked in Setup, and selling unit split (the selling units configured in Setup).
 * The Forecast pages are static, so default values are the ones the pages load with. Launch Details restates the Launch & Lifecycle setup values.
 */
export function buildTables(state: SetupState): TableDef[] {
  const tables: TableDef[] = [];
  const split = state.config["sku-split"] === "Yes";
  const skus = state.skus.map((sku) => sku.pack);
  if (state.config.methodology === "Epidemiology") {
    tables.push({ id: "market-estimation", step: "market-estimation", title: "Market Estimation: Epidemiology inputs", columns: MONTHS_2026_2027, rows: [
      { id: "prevalent-incidence-pop", label: "Prevalent/Incidence Population", base: fill("100000") }, { id: "dx-rate", label: "Diagnosis rate (Dx)", base: fill("90 %") }, { id: "tx-rate", label: "Treatment rate (Tx)", base: fill("70 %") },
      { id: "disease-stage-biomarker", label: "Disease Stage/Biomarker %", base: fill("90 %") }, { id: "treatment-category-class-share", label: "Treatment Category / Class Share %", base: fill("60 %") }, { id: "product-share", label: "Product Share %", base: fill("25 %") },
      { id: "dosage-in-mg", label: "Dosage (in mg OR units per day)", base: fill("300") }, { id: "dot", label: "DoT (# of days)", base: fill("365 days") }, { id: "compliance", label: "Compliance (%)", base: fill("90 %") },
    ] });
  } else {
    tables.push({ id: "market-estimation", step: "market-estimation", title: "Market Estimation: Volume", note: "Statistical model outputs and the Custom Baseline are calculated, so only Custom YOY Growth is an input.", columns: VOLUME_YEARS, rows: [
      { id: "custom-yoy", label: "Custom YOY Growth (%)", base: fill("0 %", 8) },
    ] });
  }
  // Market Events: each event is a column and its properties are the rows. Adding an event is a structural change; the values below are parameters.
  const eventValue: Record<string, (i: number) => string> = { "event-name": (i) => `Event Name ${i + 1}`, "start-date": () => "2021-06-01", ttp: () => "12 Months", impact: () => "60 %" };
  const eventRows: [string, string][] = [["event-name", "Event Name"], ["start-date", "Start Date"], ["ttp", "TTP (Months to Peak)"], ["impact", "Impact"]];
  tables.push({ id: "market-events", step: "market-events", title: "Market Events", columns: state.events, columnNoun: "events", rowHeader: "Event properties", newColumns: state.events.filter((event) => !BASE_EVENTS.includes(event)),
    rows: eventRows.map(([id, label]) => ({ id, label, base: state.events.map((_, i) => eventValue[id](i)) })) });
  const launchRows = (): TableRow[] => [
    { id: "loe-date", label: "LoE Date", base: fill(state.values["loe-date"]) }, { id: "sandoz-launch-date", label: "Sandoz Launch Date", base: fill(state.values["sandoz-launch-date"]) },
    { id: "ooe", label: "OoE", base: fill(state.values["ooe"]) }, { id: "competition", label: "Competition Scenario", base: fill(state.values["competition"]) },
  ];
  const demandRows = (): TableRow[] => [{ id: "gx-bio-penetration", label: "GX/Bio Penetration", base: fill("35 %") }, { id: "sandoz-share", label: "Sandoz Share", base: fill("35 %") }];
  const revenueRows = (): TableRow[] => [{ id: "sandoz-tpc", label: "Sandoz TPC", base: fill("$ 1000") }, { id: "gm-target", label: "GM Target (%)", base: fill("35 %") }];
  const per = (step: StepSlug, id: string, title: string, rows: () => TableRow[], note?: string) => {
    if (!split) tables.push({ id, step, title, note, columns: MONTHS_2026_2027, rows: rows() });
    else for (const pack of skus) tables.push({ id: `${id}-${slug(pack)}`, step, title: `${title}: ${pack}`, note, columns: MONTHS_2026_2027, rows: rows() });
  };
  per("launch-details", "launch", "Launch Details", launchRows);
  per("demand", "demand", "Demand Estimation", demandRows);
  if (!split) {
    for (const group of SEGMENT_GROUPS) {
      const picked = group.leaves.filter((item) => state.segments.includes(`${group.name} - ${item}`));
      if (picked.length) tables.push({ id: `seg-${slug(group.name)}`, step: "demand", title: `Market Segmentation: ${group.name} (${picked.length})`, columns: MONTHS_2026_2027, rows: picked.map((item) => ({ id: slug(item), label: item, base: fill("35 %") })) });
    }
  } else {
    for (const option of state.segments) tables.push({ id: `seg-${slug(option)}`, step: "demand", title: `Market Segmentation: ${option}`, columns: MONTHS_2026_2027, rows: skus.map((pack) => ({ id: slug(pack), label: pack, base: fill("35 %") })) });
  }
  per("revenue", "revenue", `Revenue Estimation (${state.config["revenue-method"]})`, revenueRows);
  return tables;
}

// ---------- Edits ----------
export type ValueEdit = {
  id: string; tableId: string; tableTitle: string; step: StepSlug; rowId: string; rowLabel: string;
  /** The periods this edit set, with the value before and after in each. */
  cells: { period: string; before: string; after: string }[];
  by: string; at: string; reason: string;
};
export type CellView = { base: string; current: string; edits: number; lastBy?: string; lastAt?: string };
export type RowView = { id: string; label: string; isNew: boolean; cells: CellView[] };
const byTime = (a: { at: string }, b: { at: string }) => Date.parse(a.at) - Date.parse(b.at);
/** Chronological edits to one table; ties keep the order in which they were recorded. */
export const tableEdits = (edits: ValueEdit[], tableId: string) => edits.map((edit, index) => ({ edit, index })).filter(({ edit }) => edit.tableId === tableId)
  .sort((a, b) => byTime(a.edit, b.edit) || a.index - b.index).map(({ edit }) => edit);

/** The working table: the loaded values with every edit replayed oldest first, so the latest edit is the current value. */
export function replayTable(table: TableDef, edits: ValueEdit[], baseRows: string[] = table.rows.map((row) => row.id)): RowView[] {
  const events = tableEdits(edits, table.id);
  return table.rows.map((row) => {
    const cells: CellView[] = row.base.map((value) => ({ base: value, current: value, edits: 0 }));
    for (const edit of events.filter((item) => item.rowId === row.id)) {
      for (const cell of edit.cells) {
        const at = table.columns.indexOf(cell.period);
        if (at >= 0) Object.assign(cells[at], { current: cell.after, edits: cells[at].edits + 1, lastBy: edit.by, lastAt: edit.at });
      }
    }
    return { id: row.id, label: row.label, isNew: !baseRows.includes(row.id), cells };
  });
}

export type EditStatus = "current" | "superseded" | "partly-superseded";
/** Whether an edit still holds the current value: a later edit to the same periods supersedes it (the earlier edit stays in the history). */
export function editStatuses(edits: ValueEdit[], tableId: string): Map<string, { status: EditStatus; position: number; total: number; replaced: string[] }> {
  const out = new Map<string, { status: EditStatus; position: number; total: number; replaced: string[] }>();
  const rows = new Map<string, ValueEdit[]>();
  for (const edit of tableEdits(edits, tableId)) rows.set(edit.rowId, [...(rows.get(edit.rowId) ?? []), edit]);
  for (const list of rows.values()) list.forEach((edit, index) => {
    const later = list.slice(index + 1);
    const replaced = edit.cells.map((cell) => cell.period).filter((period) => later.some((item) => item.cells.some((cell) => cell.period === period)));
    out.set(edit.id, { status: replaced.length === 0 ? "current" : replaced.length === edit.cells.length ? "superseded" : "partly-superseded", position: index + 1, total: list.length, replaced });
  });
  return out;
}
/** "Jan 2026–Mar 2026" for contiguous periods, or the list for scattered ones. */
export function periodRange(periods: string[], columns: string[]): string {
  const idx = periods.map((period) => columns.indexOf(period)).filter((i) => i >= 0).sort((a, b) => a - b);
  if (!idx.length) return "";
  const runs: string[] = [];
  for (let i = 0; i < idx.length; i++) { let end = i; while (idx[end + 1] === idx[end] + 1) end++; runs.push(end === i ? columns[idx[i]] : `${columns[idx[i]]}–${columns[idx[end]]}`); i = end; }
  return runs.join(", ");
}

// ---------- Structural changes ----------
export type StructuralKind = "setup-field-changed" | "setup-option-added" | "setup-option-removed" | "sku-added" | "sku-removed" | "sku-modified" | "config-changed" | "event-added";
export type StructuralChange = {
  id: string; kind: StructuralKind;
  /** The Forecast page the change was made on (a Setup page or a Workspace page). */
  page: string; fieldId?: string; subject: string; before: string; after: string;
  by: string; at: string; reason: string;
};
export const STRUCTURAL_LABELS: Record<StructuralKind, string> = {
  "setup-field-changed": "Field changed", "setup-option-added": "Option selected", "setup-option-removed": "Option unselected", "sku-added": "Selling unit added", "sku-removed": "Selling unit removed", "sku-modified": "Selling unit modified",
  "config-changed": "Selection changed", "event-added": "Event added",
};
export type ChangeNature = "added" | "removed" | "modified";
export const structuralNature = (kind: StructuralKind): ChangeNature => ["setup-option-added", "sku-added", "event-added"].includes(kind) ? "added" : ["setup-option-removed", "sku-removed"].includes(kind) ? "removed" : "modified";

// ---------- Versions, people, decisions ----------
export type ReviewUser = { id: string; name: string; specialty: string; stage: "country" | "region" | "owner" };
export const REVIEW_USERS: ReviewUser[] = [
  { id: "mariana", name: "Mariana Costa", specialty: "Country pricing", stage: "country" },
  { id: "pedro", name: "Pedro Alves", specialty: "Country market access", stage: "country" },
  { id: "sofia", name: "Sofia Martins", specialty: "Regional market access", stage: "region" },
];
export type ReviewDecision = { status: "Approved" | "Rejected"; reason: string; by: string; at: string };
export type WorkflowEvent = { id: string; kind: "submission" | "decision" | "version"; text: string; by: string; at: string; reason: string };
export type ReviewVersion = {
  schema: 4; id: string; forecastId: string; number: number; label: string; savedBy: string; savedAt: string; basedOn?: string;
  structural: StructuralChange[]; edits: ValueEdit[];
  /** Forecast Owner decisions by item: a structural change id, or a table id for the edits to that table. */
  decisions: Record<string, ReviewDecision>;
  workflow: WorkflowEvent[];
  submitted?: { by: string; at: string };
  ownerDecision?: ReviewDecision;
};
export type ReviewForecast = { id: string; product: string; owner: string; due: string };
export const REVIEW_FORECASTS: ReviewForecast[] = [
  { id: "sdz-ustekinumab", product: "SDZ-Ustekinumab", owner: "Nalina S.", due: "11 November 2026" },
  { id: "sdz-edaravone", product: "SDZ-Edaravone", owner: "Rishabh K.", due: "14 November 2026" },
];

export const versionState = (version: Pick<ReviewVersion, "structural">) => applySetupChanges(version.structural);
export const versionTables = (version: Pick<ReviewVersion, "structural">) => buildTables(versionState(version));
export const baseTables = () => buildTables(baseSetup());
/** Tables whose edits belong to a configuration that is no longer selected. Their history stays visible. */
export function inactiveEditedTables(version: ReviewVersion): { tableId: string; title: string; step: StepSlug }[] {
  const active = new Set(versionTables(version).map((table) => table.id));
  const seen = new Map<string, { tableId: string; title: string; step: StepSlug }>();
  for (const edit of version.edits) if (!active.has(edit.tableId) && !seen.has(edit.tableId)) seen.set(edit.tableId, { tableId: edit.tableId, title: edit.tableTitle, step: edit.step });
  return [...seen.values()];
}
/** Whether a row or table exists in Version 1 (otherwise it is new in this version). */
export const baseRowIds = (tableId: string) => baseTables().find((table) => table.id === tableId)?.rows.map((row) => row.id) ?? [];

/** Items the Forecast Owner decides: every structural change and every table that has edits. */
export const decisionItems = (version: ReviewVersion) => [...version.structural.map((item) => item.id), ...new Set(version.edits.map((edit) => edit.tableId))];

// ---------- Seed data (illustrative) ----------
const T = (day: number, time: string) => `2026-11-${String(day).padStart(2, "0")}T${time}:00.000Z`;
type SeedEdit = { table: string; row: string; from: string; to: string; after: string; by: string; at: string; reason: string };
const SEED_STRUCTURAL: Omit<StructuralChange, "id">[] = [
  { kind: "setup-field-changed", page: "launch-lifecycle", fieldId: "product-lifecycle", subject: "Product Life cycle", before: "Initial", after: "After L-3", by: "Mariana Costa", at: T(2, "13:30"), reason: "The L-3 milestone has passed and launch is now within three years." },
  { kind: "setup-field-changed", page: "launch-lifecycle", fieldId: "sandoz-launch-date", subject: "Sandoz Launch Date", before: "2027-01-01", after: "2027-06-01", by: "Pedro Alves", at: T(2, "13:40"), reason: "Launch moved to June after the updated market access timeline." },
  { kind: "setup-field-changed", page: "launch-lifecycle", fieldId: "development-pos", subject: "Development PoS (%)", before: "85%", after: "80%", by: "Sofia Martins", at: T(2, "13:45"), reason: "Probability lowered after the regional review." },
  { kind: "setup-field-changed", page: "scope", fieldId: "horizon", subject: "Forecast Horizon", before: "L+10", after: "L+7", by: "Sofia Martins", at: T(2, "13:50"), reason: "The planning cycle now covers seven years from launch." },
  { kind: "setup-option-added", page: "scope", fieldId: "geography", subject: "Geography - United States", before: "Not selected", after: "Selected", by: "Sofia Martins", at: T(2, "13:51"), reason: "The update now covers the US as well as Canada." },
  { kind: "setup-field-changed", page: "scope", fieldId: "bulk-up", subject: "Bulk-up", before: NONE, after: "North America", by: "Sofia Martins", at: T(2, "13:52"), reason: "Volumes for the wider region are extrapolated from the anchor markets." },
  { kind: "setup-option-added", page: "scope", fieldId: "anchor-market", subject: "Anchor Market - US", before: "Not selected", after: "Selected", by: "Sofia Martins", at: T(2, "13:53"), reason: "The US is the reference market for the bulk-up." },
  { kind: "sku-added", page: "sku-pack", subject: "2 Pre-filled pens", before: "Not configured", after: "0.5 mg", by: "Mariana Costa", at: T(2, "13:55"), reason: "A second pen strength is part of the launch pack range." },
  { kind: "sku-removed", page: "sku-pack", subject: "1 VIAL", before: "300 mg", after: "Removed", by: "Mariana Costa", at: T(2, "13:56"), reason: "The vial is not part of the launch pack range." },
  { kind: "setup-option-removed", page: "market-channel", subject: "Payer - Medicaid", before: "Selected", after: "Not selected", by: "Pedro Alves", at: T(2, "14:20"), reason: "Medicaid is out of scope for this update." },
  { kind: "setup-option-added", page: "market-channel", subject: "Procurement - Tender", before: "Not selected", after: "Selected", by: "Pedro Alves", at: T(2, "14:21"), reason: "Tender volume is forecast separately." },
  { kind: "config-changed", page: "revenue", fieldId: "revenue-method", subject: "Revenue methodology", before: "Cost Plus Approach", after: "Originator Benchmark", by: "Mariana Costa", at: T(2, "15:00"), reason: "Pricing is benchmarked to the originator." },
  { kind: "event-added", page: "market-events", subject: "Event 4", before: "Not in Market Events", after: "Event added", by: "Pedro Alves", at: T(2, "15:10"), reason: "The regulatory decision must be tracked as its own market event." },
];
const SEED_EDITS: Record<string, SeedEdit[]> = {
  "sdz-ustekinumab": [
    { table: "market-estimation", row: "dx-rate", from: "Jan 2026", to: "Jun 2026", after: "88 %", by: "Mariana Costa", at: T(2, "09:00"), reason: "Initial adjustment using the regional registry." },
    { table: "market-estimation", row: "dx-rate", from: "Jan 2026", to: "Jun 2026", after: "86 %", by: "Pedro Alves", at: T(2, "10:00"), reason: "Aligned with market access evidence." },
    { table: "market-estimation", row: "dx-rate", from: "Jan 2026", to: "Jun 2026", after: "85 %", by: "Sofia Martins", at: T(3, "09:30"), reason: "Updated with the latest registry figures." },
    { table: "market-estimation", row: "dx-rate", from: "Mar 2026", to: "Apr 2026", after: "83 %", by: "Pedro Alves", at: T(3, "09:50"), reason: "Spring registry data shows a lower diagnosis rate." },
    { table: "market-estimation", row: "tx-rate", from: "Jul 2026", to: "Dec 2027", after: "72 %", by: "Sofia Martins", at: T(3, "10:12"), reason: "Raised after the new access agreements." },
    { table: "market-estimation", row: "compliance", from: "Jan 2026", to: "Dec 2026", after: "85 %", by: "Pedro Alves", at: T(3, "10:20"), reason: "Observed compliance is lower than loaded." },
    { table: "market-estimation", row: "compliance", from: "Jul 2026", to: "Dec 2026", after: "83 %", by: "Mariana Costa", at: T(3, "11:00"), reason: "Further drop in the second half of 2026." },
    { table: "market-events", row: "start-date", from: "Event 1", to: "Event 1", after: "2021-09-01", by: "Mariana Costa", at: T(3, "11:10"), reason: "The start moved to September after the revised guidance." },
    { table: "market-events", row: "impact", from: "Event 2", to: "Event 2", after: "55 %", by: "Pedro Alves", at: T(3, "11:20"), reason: "Reduced the expected impact after the latest guidance." },
    { table: "market-events", row: "ttp", from: "Event 4", to: "Event 4", after: "6 Months", by: "Pedro Alves", at: T(3, "11:25"), reason: "A regulatory decision reaches its peak effect quickly." },
    { table: "seg-product-type", row: "retail", from: "Jan 2026", to: "Mar 2026", after: "30 %", by: "Pedro Alves", at: T(3, "11:40"), reason: "Demand shifts towards hospitals." },
    { table: "seg-payer", row: "public", from: "Jan 2026", to: "Dec 2026", after: "40 %", by: "Sofia Martins", at: T(3, "11:50"), reason: "Public payers take a larger share." },
    { table: "launch", row: "competition", from: "Jan 2027", to: "Dec 2027", after: "2", by: "Pedro Alves", at: T(3, "12:10"), reason: "A second competitor is expected in 2027." },
    { table: "demand", row: "gx-bio-penetration", from: "Jul 2026", to: "Dec 2027", after: "38 %", by: "Mariana Costa", at: T(3, "12:40"), reason: "Higher penetration after tender timing." },
    { table: "demand", row: "sandoz-share", from: "Jan 2027", to: "Dec 2027", after: "33 %", by: "Mariana Costa", at: T(3, "12:50"), reason: "Share lowered for the competitor entry." },
    { table: "demand", row: "sandoz-share", from: "Jan 2027", to: "Dec 2027", after: "31 %", by: "Sofia Martins", at: T(3, "13:00"), reason: "Further lowered after the regional review." },
    { table: "revenue", row: "sandoz-tpc", from: "Jan 2027", to: "Dec 2027", after: "$ 1050", by: "Mariana Costa", at: T(3, "13:20"), reason: "Higher cost assumption." },
    { table: "revenue", row: "gm-target", from: "Jan 2027", to: "Dec 2027", after: "38 %", by: "Mariana Costa", at: T(3, "13:30"), reason: "Margin target raised with the revised pricing." },
  ],
  "sdz-edaravone": [
    { table: "market-estimation", row: "compliance", from: "Jan 2026", to: "Dec 2027", after: "88 %", by: "Sofia Martins", at: T(2, "10:15"), reason: "Revised compliance assumption." },
    { table: "revenue", row: "sandoz-tpc", from: "Jan 2027", to: "Dec 2027", after: "$ 1040", by: "Sofia Martins", at: T(2, "11:05"), reason: "Revised cost assumption." },
  ],
};
const LATEST: Record<string, number> = { "sdz-ustekinumab": 3, "sdz-edaravone": 2 };

function materialiseEdits(forecastId: string, structural: StructuralChange[], list: SeedEdit[], numbers: string): ValueEdit[] {
  const tables = buildTables(applySetupChanges(structural));
  const out: ValueEdit[] = [];
  const working = new Map<string, string>();
  [...list].sort(byTime).forEach((seed, index) => {
    const table = tables.find((item) => item.id === seed.table);
    const row = table?.rows.find((item) => item.id === seed.row);
    if (!table || !row) return;
    const [first, last] = [table.columns.indexOf(seed.from), table.columns.indexOf(seed.to)];
    const periods = first < 0 || last < first ? [] : table.columns.slice(first, last + 1);
    const cells = periods.map((period) => { const key = `${table.id}|${row.id}|${period}`; const before = working.get(key) ?? row.base[table.columns.indexOf(period)]; working.set(key, seed.after); return { period, before, after: seed.after }; });
    out.push({ id: `${forecastId}:${numbers}:edit:${index}`, tableId: table.id, tableTitle: table.title, step: table.step, rowId: row.id, rowLabel: row.label, cells, by: seed.by, at: seed.at, reason: seed.reason });
  });
  return out;
}

export function initialReviewVersions(): ReviewVersion[] {
  return REVIEW_FORECASTS.flatMap((forecast) => {
    const latest = LATEST[forecast.id];
    return Array.from({ length: latest }, (_, index): ReviewVersion => {
      const number = index + 1;
      const isLatest = number === latest;
      const all = forecast.id === "sdz-ustekinumab" ? SEED_STRUCTURAL : [];
      const structural = (number === 1 ? [] : isLatest ? all : all.filter((item) => item.fieldId === "product-lifecycle")).map((item, i): StructuralChange => ({ ...item, id: `${forecast.id}:v${number}:s${i}` }));
      const seeds = number === 1 ? [] : isLatest ? SEED_EDITS[forecast.id] : SEED_EDITS[forecast.id].filter((seed) => seed.table === "market-estimation" && seed.row === "dx-rate");
      const edits = materialiseEdits(forecast.id, structural, seeds, `v${number}`);
      const last = Math.max(Date.parse("2026-11-01T09:00:00.000Z"), ...edits.map((edit) => Date.parse(edit.at)), ...structural.map((item) => Date.parse(item.at)));
      const version: ReviewVersion = { schema: 4, id: `${forecast.id}:v${number}`, forecastId: forecast.id, number, label: number === 1 ? "Base case" : `Team iteration ${number}`, savedBy: edits[0]?.by ?? "Mariana Costa",
        savedAt: new Date(last + 30 * 60000).toISOString(), structural, edits, decisions: {}, workflow: [] };
      if (forecast.id === "sdz-edaravone" && isLatest) {
        version.submitted = { by: "Sofia Martins", at: "2026-11-03T14:00:00.000Z" };
        version.workflow.push({ id: `${version.id}:submission`, kind: "submission", text: "Version submitted for Forecast Owner approval", by: "Sofia Martins", at: version.submitted.at, reason: "Team iterations complete; update aligned internally." });
      }
      return version;
    });
  });
}

// ---------- Version numbering ----------
export const reviewVersionStatus = (version: ReviewVersion) => version.ownerDecision?.status ?? (version.submitted ? "Awaiting Forecast Owner approval" : version.number === 1 ? "Base case" : "Team iteration");
/** Base is 1; team iterations are 1.1, 1.2, ... until the Forecast Owner approves one, which becomes 2 (its iterations are 2.1, 2.2, ...). */
export function versionLabels(versions: ReviewVersion[]): Record<string, string> {
  const labels: Record<string, string> = {};
  let major = 1, minor = 0;
  [...versions].sort((a, b) => a.number - b.number).forEach((item, index) => {
    if (index === 0) { labels[item.id] = "1"; return; }
    if (item.ownerDecision?.status === "Approved") { major += 1; minor = 0; labels[item.id] = String(major); } else { minor += 1; labels[item.id] = `${major}.${minor}`; }
  });
  return labels;
}
/** The version a working iteration is compared with: the Base, or the last approved version before it. */
export function derivedFromVersion(version: ReviewVersion, versions: ReviewVersion[]): ReviewVersion | undefined {
  const siblings = versions.filter((item) => item.forecastId === version.forecastId);
  const labels = versionLabels(siblings);
  return siblings.filter((item) => item.number < version.number && !labels[item.id].includes(".")).sort((a, b) => b.number - a.number)[0];
}

// ---------- Rules: team members edit and submit, only the Forecast Owner decides ----------
function requireTeamDraft(version: ReviewVersion, user: ReviewUser) {
  if (user.stage === "owner") throw new Error("The Forecast Owner reviews submitted versions. Team members edit and submit iterations.");
  if (version.number === 1) throw new Error("The Base case is preserved. Make changes in a new iteration.");
  if (version.submitted || version.ownerDecision) throw new Error("This submitted version is preserved. Continue in a new iteration.");
}
function requireApprover(version: ReviewVersion, user: ReviewUser) {
  const forecast = REVIEW_FORECASTS.find((item) => item.id === version.forecastId);
  if (user.stage !== "owner" || user.name !== forecast?.owner) throw new Error("Only this forecast's Forecast Owner can approve or reject submitted changes.");
  if (!version.submitted) throw new Error("The team must submit this version before the Forecast Owner decides.");
  if (version.ownerDecision) throw new Error("The Forecast Owner's decision on this version has already been recorded.");
}
const addWorkflow = (version: ReviewVersion, entry: Omit<WorkflowEvent, "id">): WorkflowEvent[] => [...version.workflow, { ...entry, id: `${version.id}:wf:${version.workflow.length}` }];

/** Adapter for a value edit. Every edit is its own event, including repeats by the same person. The previous value is read from the working table. */
export function recordEdit(version: ReviewVersion, input: { tableId: string; rowId: string; from: string; to: string; after: string; reason: string }, user: ReviewUser, at: string): ReviewVersion {
  requireTeamDraft(version, user);
  if (!input.reason.trim()) throw new Error("A rationale is required for every edit.");
  const table = versionTables(version).find((item) => item.id === input.tableId);
  const row = table?.rows.find((item) => item.id === input.rowId);
  if (!table || !row) throw new Error("That table or row does not exist under the selected configuration.");
  const start = table.columns.indexOf(input.from), end = table.columns.indexOf(input.to);
  if (start < 0 || end < start) throw new Error("Choose a valid period range.");
  const current = replayTable(table, version.edits).find((item) => item.id === row.id)!;
  const cells = table.columns.slice(start, end + 1).map((period, i) => ({ period, before: current.cells[start + i].current, after: input.after }));
  if (cells.every((cell) => cell.before === cell.after)) throw new Error("The new value has not changed.");
  const edit: ValueEdit = { id: `${version.id}:edit:${version.edits.length}`, tableId: table.id, tableTitle: table.title, step: table.step, rowId: row.id, rowLabel: row.label, cells, by: user.name, at, reason: input.reason.trim() };
  return { ...version, savedBy: user.name, savedAt: at, edits: [...version.edits, edit] };
}

type StructuralInput = { page: string; kind: StructuralKind; fieldId?: string; subject: string; after: string; reason: string };
/**
 * Adapter for Setup and selection changes. The before value is read from the version. Project ID, molecule and therapy area identify
 * the drug and cannot be changed.
 */
export function recordStructuralChange(version: ReviewVersion, input: StructuralInput, user: ReviewUser, at: string): ReviewVersion {
  requireTeamDraft(version, user);
  if (!input.reason.trim()) throw new Error("A rationale is required for every structural change.");
  if (input.fieldId && IDENTITY_FIELD_IDS.includes(input.fieldId)) throw new Error("Project ID, molecule and therapy area identify the forecast and cannot change.");
  const state = versionState(version);
  let before = "", after = input.after;
  const multi = multiOption(input);
  if (multi) {
    // Geography and Anchor Market: countries or markets are selected and unselected one at a time.
    const { field, option } = multi;
    if (!fieldActive(field, state)) throw new Error(`Select a ${fieldDef(field.dependsOn!)!.label} region before changing ${field.label}.`);
    if (!field.options!.includes(option)) throw new Error(`${option} is not an option for ${field.label}.`);
    const selected = state.multi[field.id].includes(option);
    if (input.kind === "setup-option-added" ? selected : !selected) throw new Error("That option is already in the requested state.");
    if (input.kind === "setup-option-removed" && state.multi[field.id].length === 1) throw new Error(`${field.label} needs at least one selection.`);
    before = selected ? "Selected" : "Not selected"; after = input.kind === "setup-option-added" ? "Selected" : "Not selected";
  } else if (input.kind === "setup-field-changed") {
    const field = input.fieldId === "segment-type" ? undefined : fieldDef(input.fieldId ?? "");
    if (input.fieldId !== "segment-type" && !field) throw new Error("That setup field does not exist.");
    if (field?.multi) throw new Error(`${field.label} is changed by selecting or unselecting its options.`);
    if (field && !fieldActive(field, state)) throw new Error(`Select a ${fieldDef(field.dependsOn!)!.label} region before changing ${field.label}.`);
    if (field?.year && !/^\d{4}$/.test(input.after)) throw new Error(`${field.label} must be a four-digit year.`);
    if (field?.options && !field.options.includes(input.after)) throw new Error(`${input.after} is not an option for ${field.label}.`);
    before = input.fieldId === "segment-type" ? state.segmentType : state.values[input.fieldId!];
    if (before === input.after) throw new Error("The new value has not changed.");
  } else if (input.kind === "config-changed") {
    const option = CONFIG_OPTIONS[input.fieldId ?? ""];
    if (!option) throw new Error("That selection does not exist.");
    if (!option.options.includes(input.after)) throw new Error(`${input.after} is not an option for ${option.label}.`);
    before = state.config[input.fieldId!];
    if (before === input.after) throw new Error("The new value has not changed.");
  } else if (input.kind === "setup-option-added" || input.kind === "setup-option-removed") {
    const selected = state.segments.includes(input.subject);
    if (input.kind === "setup-option-added" ? selected : !selected) throw new Error("That option is already in the requested state.");
    before = selected ? "Selected" : "Not selected"; after = input.kind === "setup-option-added" ? "Selected" : "Not selected";
  } else if (input.kind === "event-added") {
    // The page adds the next event column: Event 4 after Event 3.
    if (state.events.includes(input.subject)) throw new Error("That event already exists.");
    if (input.subject !== eventName(state.events.length)) throw new Error(`The next event is ${eventName(state.events.length)}.`);
    before = "Not in Market Events"; after = "Event added";
  } else {
    const sku = state.skus.find((item) => item.pack === input.subject);
    if (input.kind === "sku-added" ? !!sku : !sku) throw new Error(input.kind === "sku-added" ? "That selling unit already exists." : "That selling unit does not exist.");
    before = sku?.volume ?? "Not configured"; if (input.kind === "sku-removed") after = "Removed";
  }
  const change: StructuralChange = { id: `${version.id}:s${version.structural.length}`, kind: input.kind, page: input.fieldId === "sku-split" ? "demand" : input.page, fieldId: input.fieldId, subject: input.subject, before, after, by: user.name, at, reason: input.reason.trim() };
  return { ...version, savedBy: user.name, savedAt: at, structural: [...version.structural, change] };
}

export function submitReviewVersion(version: ReviewVersion, user: ReviewUser, at: string, reason = "Team aligned internally; submitting for Forecast Owner review."): ReviewVersion {
  requireTeamDraft(version, user);
  if (!version.edits.length && !version.structural.length) throw new Error("There are no changes to submit.");
  return { ...version, savedBy: user.name, savedAt: at, submitted: { by: user.name, at }, workflow: addWorkflow(version, { kind: "submission", text: "Version submitted for Forecast Owner approval", by: user.name, at, reason }) };
}
/** The Forecast Owner approves or rejects one item (a structural change, or all edits to one table). A rejection needs a reason. */
export function decideItem(version: ReviewVersion, itemId: string, status: ReviewDecision["status"], reason: string, user: ReviewUser, at: string): ReviewVersion {
  requireApprover(version, user);
  if (!decisionItems(version).includes(itemId)) throw new Error("That item is not part of this version.");
  if (version.decisions[itemId]) throw new Error("This item already has a Forecast Owner decision.");
  if (status === "Rejected" && !reason.trim()) throw new Error("A reason is required to reject.");
  return { ...version, decisions: { ...version.decisions, [itemId]: { status, reason: reason.trim(), by: user.name, at } } };
}
export function decideReviewVersion(version: ReviewVersion, status: "Approved" | "Rejected", reason: string, user: ReviewUser, at: string): ReviewVersion {
  requireApprover(version, user);
  if (status === "Rejected" && !reason.trim()) throw new Error("A rejection reason is required.");
  if (status === "Approved" && !decisionItems(version).every((id) => version.decisions[id]?.status === "Approved")) throw new Error("Approve every structural change and edited table before approving the version.");
  return { ...version, ownerDecision: { status, reason: reason.trim(), by: user.name, at }, workflow: addWorkflow(version, { kind: "decision", text: `Version ${status.toLowerCase()} by Forecast Owner`, by: user.name, at, reason: reason.trim() || "Every item approved." }) };
}
/** Adapter for the Forecast editing workflow: a new iteration copies the source and never changes it. Review itself has no "Save as new version" control. */
export function createReviewIteration(versions: ReviewVersion[], source: ReviewVersion, label: string, user: ReviewUser, at: string): ReviewVersion {
  if (user.stage === "owner") throw new Error("Team members create iterations.");
  if (!label.trim()) throw new Error("Give this iteration a name or short reason.");
  const number = Math.max(0, ...versions.filter((item) => item.forecastId === source.forecastId).map((item) => item.number)) + 1;
  const next: ReviewVersion = { ...structuredClone(source), id: `${source.forecastId}:v${number}`, number, label: label.trim(), savedBy: user.name, savedAt: at, basedOn: source.id, submitted: undefined, ownerDecision: undefined, decisions: {}, workflow: [] };
  const labels = versionLabels([...versions, next]);
  next.workflow = addWorkflow(next, { kind: "version", text: `Version ${labels[next.id]} created from Version ${labels[source.id]}`, by: user.name, at, reason: label.trim() });
  return next;
}
export function isReviewVersion(value: unknown): value is ReviewVersion {
  const v = value as ReviewVersion;
  return !!v && v.schema === 4 && typeof v.id === "string" && typeof v.forecastId === "string" && Array.isArray(v.edits) && Array.isArray(v.structural) && !!v.decisions && Array.isArray(v.workflow);
}
export { setupPageLabel };
