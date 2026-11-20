import { SETUP_STEPS } from "./steps.ts";

// The four Forecast Setup pages as Review compares them. Field names, options and Version 1 values are copied from
// src/components/fx/screens/{scope,launch-lifecycle,sku-pack,market-channel}.tsx (the Forecasts tab is the source of truth).
// The screens are static and not connected to saved data, so Version 1 here is the screens' default state.

export type SetupPageSlug = "scope" | "launch-lifecycle" | "sku-pack" | "market-channel";
export const SETUP_PAGES: { slug: SetupPageSlug; label: string }[] = SETUP_STEPS.map((step) => ({ slug: step.slug as SetupPageSlug, label: step.label }));
export const setupPageLabel = (slug: string) => SETUP_PAGES.find((page) => page.slug === slug)?.label ?? slug;

export const THERAPY_AREAS = [
  "Anti-infectives / infectious diseases", "Cardiovascular", "Central nervous system (CNS)", "Oncology", "Pain", "Respiratory", "Immunology",
  "Rheumatology", "Dermatology", "Endocrinology", "Gastroenterology", "Nephrology", "Ophthalmology",
];

export type SetupField = { id: string; page: SetupPageSlug; label: string; options?: string[]; value: string };
export const SETUP_FIELDS: SetupField[] = [
  { id: "cco-platform", page: "scope", label: "CCO Platform", options: ["Gx", "AI", "Bio", "GLP-1"], value: "Gx" },
  { id: "project-id", page: "scope", label: "Project ID", value: "SANITY-2026-CA01" },
  { id: "product-source", page: "scope", label: "Product Source", options: ["In-house Product", "BD Product"], value: "In-house Product" },
  { id: "molecule", page: "scope", label: "Molecule / Product", value: "Semaglutide" },
  { id: "dosage-form", page: "scope", label: "Dosage Form", options: ["Pre-filled pen", "Pre-filled syringe", "Vial", "Tablet", "Capsule"], value: "Pre-filled pen" },
  { id: "strength", page: "scope", label: "Strength", options: ["0.25 mg", "0.5 mg", "1 mg"], value: "0.25 mg" },
  { id: "geography", page: "scope", label: "Geography", options: ["Canada", "United States", "United Kingdom", "Germany", "France"], value: "Canada" },
  { id: "granularity", page: "scope", label: "Forecast Granularity", options: ["Monthly", "Quarterly", "Annual"], value: "Monthly" },
  { id: "start-date", page: "scope", label: "Forecast Start Date", value: "2026-01-01" },
  { id: "horizon", page: "scope", label: "Forecast Horizon", options: ["L+3", "L+5", "L+7", "L+10"], value: "L+10" },
  { id: "level", page: "scope", label: "Forecast Level", options: ["Market", "Product", "SKU"], value: "Market" },
  { id: "scenario", page: "scope", label: "Scenario", options: ["Base", "Low", "High"], value: "Base" },
  { id: "indication", page: "scope", label: "Indication", value: "Type 2 Diabetes" },
  { id: "therapy-area", page: "scope", label: "Therapy Area", options: THERAPY_AREAS, value: "Oncology" },
  { id: "atc-code", page: "scope", label: "ATC Code", options: ["ATC1", "ATC2", "ATC3", "NA"], value: "ATC1" },
  { id: "nfc-code", page: "scope", label: "NFC Code", options: ["NFC1", "NFC2", "NFC3", "NA"], value: "NFC1" },
  { id: "volume-definition", page: "scope", label: "Volume Definition", options: ["SU", "Units"], value: "SU" },
  { id: "product-lifecycle", page: "launch-lifecycle", label: "Product Life cycle", options: ["Initial", "Before L-3", "After L-3"], value: "Initial" },
  { id: "launch-type", page: "launch-lifecycle", label: "Launch Type", options: ["First to file", "Shared first to file"], value: "First to file" },
  { id: "loe-date", page: "launch-lifecycle", label: "LoE Date (Loss of Exclusivity)", value: "2026-11-15" },
  { id: "sandoz-launch-date", page: "launch-lifecycle", label: "Sandoz Launch Date", value: "2027-01-01" },
  { id: "ooe", page: "launch-lifecycle", label: "OoE (Order of Entry)", options: ["1st", "2nd", "3rd", "4th+"], value: "1st" },
  { id: "competition", page: "launch-lifecycle", label: "Competition (Number of Competitors)", options: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10+"], value: "1" },
  { id: "development-pos", page: "launch-lifecycle", label: "Development PoS (%)", value: "85%" },
  { id: "ip-pos", page: "launch-lifecycle", label: "IP PoS (%)", value: "70%" },
];
/** Never change for a drug: the forecast's identity. Recording a change to one of these is rejected. */
export const IDENTITY_FIELD_IDS = ["project-id", "molecule", "therapy-area"];
export const fieldDef = (id: string) => SETUP_FIELDS.find((field) => field.id === id);

/** Volume and SKU Details rows: pack details and volume definition. */
export type SetupSku = { pack: string; volume: string };
export const BASE_SKUS: SetupSku[] = [
  { pack: "1 Pre-filled pen", volume: "0.25 mg" }, { pack: "1 Pre-filled Syring", volume: "0.25 mg" }, { pack: "1 VIAL", volume: "300 mg" },
];

/** Market & Channel Segmentation: segmentation type and the checked options, as "Group - Option". */
export const SEGMENT_TYPES = ["Product Type", "Payer", "Procurement", "Sub-national or Provinces"];
export const SEGMENT_GROUPS: { name: string; leaves: string[] }[] = [
  { name: "Product Type", leaves: ["Retail", "Hospital"] }, { name: "Payer", leaves: ["Public", "Private", "Medicare", "Medicaid"] }, { name: "Procurement", leaves: ["Tender", "Non - Tender"] },
];
export const ALL_SEGMENT_OPTIONS = SEGMENT_GROUPS.flatMap((group) => group.leaves.map((leaf) => `${group.name} - ${leaf}`));
export const BASE_SEGMENTS = ["Product Type - Retail", "Product Type - Hospital", "Payer - Public", "Payer - Private", "Payer - Medicare", "Payer - Medicaid"];
export const BASE_SEGMENT_TYPE = SEGMENT_TYPES[0];

export type SetupChangeLike = { kind: string; page?: string; fieldId?: string; subject: string; before: string; after: string; at: string };
/** Selections made on the Workspace pages that decide which input tables exist (Market Estimation methodology, SKU Split, Revenue methodology). */
export const CONFIG_OPTIONS: Record<string, { label: string; page: string; options: string[]; value: string }> = {
  methodology: { label: "Market Estimation methodology", page: "market-estimation", options: ["Epidemiology", "Volume"], value: "Epidemiology" },
  "sku-split": { label: "SKU Split", page: "demand-revenue", options: ["No", "Yes"], value: "No" },
  "revenue-method": { label: "Revenue methodology", page: "demand-revenue", options: ["Cost Plus Approach", "Originator Benchmark", "Market Price Parity"], value: "Cost Plus Approach" },
};
/** Market Events rows as the page loads them; categories can be added with "Add New Category". */
export const BASE_EVENT_ROWS = ["Event Name", "Start Date", "TTP", "Impact"];
export type SetupState = { values: Record<string, string>; skus: SetupSku[]; segments: string[]; segmentType: string; config: Record<string, string>; eventRows: string[] };
export const baseSetup = (): SetupState => ({ values: Object.fromEntries(SETUP_FIELDS.map((field) => [field.id, field.value])), skus: BASE_SKUS.map((sku) => ({ ...sku })), segments: [...BASE_SEGMENTS], segmentType: BASE_SEGMENT_TYPE, config: Object.fromEntries(Object.entries(CONFIG_OPTIONS).map(([id, item]) => [id, item.value])), eventRows: [...BASE_EVENT_ROWS] });

/** Replays setup changes, oldest first, onto Version 1's setup. */
export function applySetupChanges(changes: SetupChangeLike[]): SetupState {
  const state = baseSetup();
  for (const change of [...changes].filter((item) => item.page).sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) {
    if (change.kind === "setup-field-changed" && change.fieldId) {
      if (change.fieldId === "segment-type") state.segmentType = change.after; else state.values[change.fieldId] = change.after;
    } else if (change.kind === "config-changed" && change.fieldId) state.config[change.fieldId] = change.after;
    else if (change.kind === "row-added" && !state.eventRows.includes(change.subject)) state.eventRows.push(change.subject);
    else if (change.kind === "row-removed") state.eventRows = state.eventRows.filter((row) => row !== change.subject);
    else if (change.kind === "sku-added") state.skus.push({ pack: change.subject, volume: change.after });
    else if (change.kind === "sku-removed") state.skus = state.skus.filter((sku) => sku.pack !== change.subject);
    else if (change.kind === "sku-modified") state.skus = state.skus.map((sku) => sku.pack === change.subject ? { ...sku, volume: change.after } : sku);
    else if (change.kind === "setup-option-added" && !state.segments.includes(change.subject)) state.segments.push(change.subject);
    else if (change.kind === "setup-option-removed") state.segments = state.segments.filter((item) => item !== change.subject);
  }
  return state;
}

export type SetupRow = { key: string; label: string; before: string; current: string; status: "added" | "removed" | "modified" | "unchanged" };
/** Every setup item on one page, compared with Version 1. Options and SKU rows that were added or removed appear as their own rows. */
export function setupRows(page: SetupPageSlug, current: SetupState): SetupRow[] {
  const base = baseSetup();
  if (page === "sku-pack") {
    const packs = [...new Set([...base.skus, ...current.skus].map((sku) => sku.pack))];
    return packs.map((pack) => {
      const before = base.skus.find((sku) => sku.pack === pack), now = current.skus.find((sku) => sku.pack === pack);
      return { key: pack, label: pack, before: before?.volume ?? "Not configured", current: now?.volume ?? "Removed",
        status: !before ? "added" : !now ? "removed" : before.volume !== now.volume ? "modified" : "unchanged" };
    });
  }
  if (page === "market-channel") {
    const typeRow: SetupRow = { key: "segment-type", label: "Segmentation type", before: base.segmentType, current: current.segmentType, status: base.segmentType === current.segmentType ? "unchanged" : "modified" };
    const options = ALL_SEGMENT_OPTIONS.map((option): SetupRow => {
      const before = base.segments.includes(option), now = current.segments.includes(option);
      return { key: option, label: option, before: before ? "Selected" : "Not selected", current: now ? "Selected" : "Not selected", status: before === now ? "unchanged" : now ? "added" : "removed" };
    });
    return [typeRow, ...options];
  }
  return SETUP_FIELDS.filter((field) => field.page === page).map((field) => ({ key: field.id, label: field.label, before: base.values[field.id], current: current.values[field.id], status: base.values[field.id] === current.values[field.id] ? "unchanged" : "modified" }));
}
