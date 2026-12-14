
// The four Forecast Setup pages as Review compares them. Field names, options and Version 1 values are copied from
// src/components/fx/screens/{scope,launch-lifecycle,sku-pack,market-channel}.tsx (the Forecasts tab is the source of truth).
// The screens are static and not connected to saved data, so Version 1 here is the screens' default state.

export type SetupPageSlug = "scope" | "launch-lifecycle" | "sku-pack" | "market-channel";
// TODO: Review still compares the Setup pages as they were before the 7 Dec UI review (Bulk-up, separate selling unit and segmentation pages).
// The live Setup is now 3 steps (Volume, Selling unit and Segmentations is one, then Assign Co-owners); bring this mirror and its seed data in line in the Review session.
export const SETUP_PAGES: { slug: SetupPageSlug; label: string }[] = [
  { slug: "scope", label: "Scope Configuration" }, { slug: "launch-lifecycle", label: "Launch & Lifecycle Configuration" },
  { slug: "sku-pack", label: "Volume and Selling unit Details" }, { slug: "market-channel", label: "Market & Channel Segmentation" },
];
export const setupPageLabel = (slug: string) => SETUP_PAGES.find((page) => page.slug === slug)?.label ?? slug;

export const THERAPY_AREAS = [
  "Anti-infectives / infectious diseases", "Cardiovascular", "Central nervous system (CNS)", "Oncology", "Pain", "Respiratory", "Immunology",
  "Rheumatology", "Dermatology", "Endocrinology", "Gastroenterology", "Nephrology", "Ophthalmology",
];

/** Bulk-up: "None" switches the dependent fields off; any region switches them on (Anchor Market, Bulk-up Parameter, L0 Year). */
export const NONE = "None";
export const BULKUP_REGIONS = [NONE, "Rest of Europe (ROE)", "Europe", "North America", "Latin America", "Asia Pacific", "Middle East & Africa"];
export const ANCHOR_REGIONS = ["EU5", "US", "Canada", "Japan"];

/** `multi` fields hold several selected options (value is the default selection, comma separated). `dependsOn` fields only exist while that field is not "None". */
export type SetupField = { id: string; page: SetupPageSlug; label: string; options?: string[]; value: string; multi?: boolean; dependsOn?: string; year?: boolean };
export const SETUP_FIELDS: SetupField[] = [
  { id: "cco-platform", page: "scope", label: "CCO Platform", options: ["Gx", "AI", "Bio", "GLP-1"], value: "Gx" },
  { id: "project-id", page: "scope", label: "Project ID", value: "SANITY-2026-CA01" },
  { id: "product-source", page: "scope", label: "Product Source", options: ["In-house", "BD"], value: "In-house" },
  { id: "molecule", page: "scope", label: "Molecule / Product", value: "Semaglutide" },
  { id: "dosage-form", page: "scope", label: "Dosage Form", options: ["Pre-filled pen", "Pre-filled syringe", "Vial", "Tablet", "Capsule"], value: "Pre-filled pen" },
  { id: "strength", page: "scope", label: "Strength", options: ["0.25 mg", "0.5 mg", "1 mg"], value: "0.25 mg" },
  { id: "geography", page: "scope", label: "Geography", options: ["Canada", "United States", "United Kingdom", "Germany", "France"], value: "Canada", multi: true },
  { id: "bulk-up", page: "scope", label: "Bulk-up", options: BULKUP_REGIONS, value: NONE },
  { id: "anchor-market", page: "scope", label: "Anchor Market", options: ANCHOR_REGIONS, value: "EU5", multi: true, dependsOn: "bulk-up" },
  { id: "bulkup-parameter", page: "scope", label: "Bulk-up Parameter", options: ["Volume", "Price"], value: "Volume", dependsOn: "bulk-up" },
  { id: "l0-year", page: "scope", label: "L0 Year (Sandoz Launch Year)", value: "2027", dependsOn: "bulk-up", year: true },
  { id: "granularity", page: "scope", label: "Forecast Time Granularity", options: ["Monthly", "Yearly"], value: "Monthly" },
  { id: "start-date", page: "scope", label: "Model Start Date", value: "2026-01-01" },
  { id: "horizon", page: "scope", label: "Forecast Horizon", options: ["L+3", "L+5", "L+7", "L+10"], value: "L+10" },
  { id: "level", page: "scope", label: "Forecast Level", options: ["Market", "Product", "Selling unit"], value: "Market" },
  { id: "scenario", page: "scope", label: "Scenario", options: ["Base", "Upside", "Downside"], value: "Base" },
  { id: "indication", page: "scope", label: "Indication", value: "Type 2 Diabetes" },
  { id: "therapy-area", page: "scope", label: "Therapy Area", options: THERAPY_AREAS, value: "Oncology" },
  { id: "atc-code", page: "scope", label: "ATC Code", options: ["ATC1", "ATC2", "ATC3", "ATC4", "NA"], value: "ATC1" },
  { id: "nfc-code", page: "scope", label: "NFC Code", options: ["NFC1", "NFC2", "NFC3", "NA"], value: "NFC1" },
  { id: "volume-definition", page: "scope", label: "Volume Definition", options: ["SU", "Units"], value: "SU" },
  { id: "product-lifecycle", page: "launch-lifecycle", label: "Product Life cycle", options: ["Initial", "Before L-3", "After L-3"], value: "Initial" },
  { id: "launch-type", page: "launch-lifecycle", label: "Launch Type", options: ["First to file", "Shared first to file"], value: "First to file" },
  { id: "loe-date", page: "launch-lifecycle", label: "LoE Date (Loss of Exclusivity)", value: "2026-11-15" },
  { id: "sandoz-launch-date", page: "launch-lifecycle", label: "Sandoz Launch Date", value: "2027-01-01" },
  { id: "ooe", page: "launch-lifecycle", label: "OoE (Order of Entry)", options: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "9+"], value: "1" },
  { id: "competition", page: "launch-lifecycle", label: "Competition (Number of Competitors)", options: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "9+"], value: "1" },
  { id: "development-pos", page: "launch-lifecycle", label: "Development PoS (%)", value: "85%" },
  { id: "ip-pos", page: "launch-lifecycle", label: "IP PoS (%)", value: "70%" },
];
/** Never change for a drug: the forecast's identity. Recording a change to one of these is rejected. */
export const IDENTITY_FIELD_IDS = ["project-id", "molecule", "therapy-area"];
export const fieldDef = (id: string) => SETUP_FIELDS.find((field) => field.id === id);

/** Volume and Selling unit Details rows: pack details and volume definition. */
export type SetupSku = { pack: string; volume: string };
export const BASE_SKUS: SetupSku[] = [
  { pack: "1 Pre-filled pen", volume: "0.25 mg" }, { pack: "1 Pre-filled Syring", volume: "0.25 mg" }, { pack: "1 VIAL", volume: "300 mg" },
];

/** Market & Channel Segmentation: segmentation type and the checked options, as "Group - Option". */
export const SEGMENT_TYPES = ["Product Type", "Payer", "Procurement", "Molecule", "Sub-national or Provinces"];
export const SEGMENT_GROUPS: { name: string; leaves: string[] }[] = [
  { name: "Product Type", leaves: ["Retail", "Hospital"] }, { name: "Payer", leaves: ["Public", "Private", "Medicare", "Medicaid"] }, { name: "Procurement", leaves: ["Tender", "Non - Tender"] }, { name: "Molecule", leaves: ["Semaglutide"] },
];
/** A segmentation field with no options of its own: ticked as a whole. */
export const SUBNATIONAL = "Sub-national or Provinces";
export const ALL_SEGMENT_OPTIONS = SEGMENT_GROUPS.flatMap((group) => group.leaves.map((leaf) => `${group.name} - ${leaf}`));
export const BASE_SEGMENTS = ["Product Type - Retail", "Product Type - Hospital", "Payer - Public", "Payer - Private", "Payer - Medicare", "Payer - Medicaid"];
export const BASE_SEGMENT_TYPE = SEGMENT_TYPES[0];

export type SetupChangeLike = { kind: string; page?: string; fieldId?: string; subject: string; before: string; after: string; at: string };
/** Selections made on the Workspace pages that decide which input tables exist (Market Estimation methodology, Selling unit split, Revenue methodology). */
export const CONFIG_OPTIONS: Record<string, { label: string; page: string; options: string[]; value: string }> = {
  methodology: { label: "Market Estimation methodology", page: "market-estimation", options: ["Epidemiology", "Volume"], value: "Epidemiology" },
  "sku-split": { label: "Selling unit split", page: "demand", options: ["No", "Yes"], value: "No" },
  "revenue-method": { label: "Revenue methodology", page: "revenue", options: ["Cost Plus Approach", "Originator Benchmark"], value: "Originator Benchmark" },
};
/** Market Events as the page loads them: each event is a column and its properties are the rows. "Add New Event" adds the next column (Event 4, ...). */
export const EVENT_PROPERTIES = ["Event Name", "Start Date", "TTP (Months to Peak)", "Impact"];
export const BASE_EVENTS = ["Event 1", "Event 2", "Event 3"];
export const eventName = (index: number) => `Event ${index + 1}`;
export type SetupState = { values: Record<string, string>; multi: Record<string, string[]>; skus: SetupSku[]; segments: string[]; segmentType: string; config: Record<string, string>; events: string[] };
export const baseSetup = (): SetupState => ({ values: Object.fromEntries(SETUP_FIELDS.filter((field) => !field.multi).map((field) => [field.id, field.value])), multi: Object.fromEntries(SETUP_FIELDS.filter((field) => field.multi).map((field) => [field.id, field.value.split(", ")])), skus: BASE_SKUS.map((sku) => ({ ...sku })), segments: [...BASE_SEGMENTS], segmentType: BASE_SEGMENT_TYPE, config: Object.fromEntries(Object.entries(CONFIG_OPTIONS).map(([id, item]) => [id, item.value])), events: [...BASE_EVENTS] });

/** For an option selected or unselected on a multi-select field (Geography, Anchor Market): the field and the option. The subject reads "Geography - Germany". */
export function multiOption(change: Pick<SetupChangeLike, "kind" | "fieldId" | "subject">): { field: SetupField; option: string } | undefined {
  const field = change.fieldId ? fieldDef(change.fieldId) : undefined;
  if (!field?.multi || !["setup-option-added", "setup-option-removed"].includes(change.kind)) return undefined;
  return { field, option: change.subject.slice(field.label.length + 3) };
}
/** Whether a field is on the page: dependent fields only show while their controlling field is not "None". */
export const fieldActive = (field: SetupField, state: SetupState) => !field.dependsOn || state.values[field.dependsOn] !== NONE;

/** Replays setup changes, oldest first, onto Version 1's setup. */
export function applySetupChanges(changes: SetupChangeLike[]): SetupState {
  const state = baseSetup();
  for (const change of [...changes].filter((item) => item.page).sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) {
    const picked = multiOption(change);
    if (picked) {
      const now = new Set(state.multi[picked.field.id]);
      if (change.kind === "setup-option-added") now.add(picked.option); else if (change.kind === "setup-option-removed") now.delete(picked.option);
      state.multi[picked.field.id] = picked.field.options!.filter((option) => now.has(option));
    } else if (change.kind === "setup-field-changed" && change.fieldId) {
      if (change.fieldId === "segment-type") state.segmentType = change.after; else state.values[change.fieldId] = change.after;
      // Switching Bulk-up off removes its dependent fields from the page, so they return to their defaults if it is switched on again.
      if (change.fieldId === "bulk-up" && change.after === NONE) for (const field of SETUP_FIELDS.filter((item) => item.dependsOn === "bulk-up")) { if (field.multi) state.multi[field.id] = field.value.split(", "); else state.values[field.id] = field.value; }
    } else if (change.kind === "config-changed" && change.fieldId) state.config[change.fieldId] = change.after;
    else if (change.kind === "event-added" && !state.events.includes(change.subject)) state.events.push(change.subject);
    else if (change.kind === "sku-added") state.skus.push({ pack: change.subject, volume: change.after });
    else if (change.kind === "sku-removed") state.skus = state.skus.filter((sku) => sku.pack !== change.subject);
    else if (change.kind === "sku-modified") state.skus = state.skus.map((sku) => sku.pack === change.subject ? { ...sku, volume: change.after } : sku);
    else if (change.kind === "setup-option-added" && !state.segments.includes(change.subject)) state.segments.push(change.subject);
    else if (change.kind === "setup-option-removed") state.segments = state.segments.filter((item) => item !== change.subject);
  }
  return state;
}

export type SetupRow = { key: string; label: string; before: string; current: string; status: "added" | "removed" | "modified" | "unchanged" };
/** Every setup item on one page, compared with Version 1. Options and selling unit rows that were added or removed appear as their own rows. */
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
    // One row per segmentation field (Product Type, Payer, Procurement, Sub-national or Provinces), listing what is ticked in each version.
    const ticked = (state: SetupState, group: { name: string; leaves: string[] }) => group.leaves.filter((leaf) => state.segments.includes(`${group.name} - ${leaf}`)).join(", ") || "None selected";
    const options = SEGMENT_GROUPS.map((group): SetupRow => {
      const before = ticked(base, group), now = ticked(current, group);
      return { key: group.name, label: group.name, before, current: now, status: before === now ? "unchanged" : "modified" };
    });
    const sub = (state: SetupState) => state.segments.includes(SUBNATIONAL) ? "Selected" : "Not selected";
    options.push({ key: SUBNATIONAL, label: SUBNATIONAL, before: sub(base), current: sub(current), status: sub(base) === sub(current) ? "unchanged" : "modified" });
    return [typeRow, ...options];
  }
  // The forecast's identity (Project ID, molecule, therapy area) cannot change and is shown in Scope, not here.
  const rows: SetupRow[] = [];
  for (const field of SETUP_FIELDS.filter((item) => item.page === page && !IDENTITY_FIELD_IDS.includes(item.id))) {
    if (!fieldActive(field, current)) continue;
    // Version 1 has Bulk-up on None, so its dependent fields did not exist there.
    const existed = fieldActive(field, base);
    if (field.multi) {
      // One row for the field, listing the selections in each version; the audit records below name each country or market added or removed.
      const before = base.multi[field.id].join(", "), now = current.multi[field.id].join(", ");
      rows.push({ key: field.id, label: field.label, before: existed ? before : "Not applicable", current: now, status: !existed ? "added" : before === now ? "unchanged" : "modified" });
    } else rows.push({ key: field.id, label: field.label, before: existed ? base.values[field.id] : "Not applicable", current: current.values[field.id], status: !existed ? "added" : base.values[field.id] === current.values[field.id] ? "unchanged" : "modified" });
  }
  return rows;
}
