// Field definitions for the Scope and Launch & Lifecycle setup pages (UI review, 7 Dec). Data only, so tests can read them.
import { THERAPY_AREAS } from "./setup-config.ts";

export type FieldDef = {
  id: string;
  label: string;
  source: "User Input" | "SANITY";
  optional?: boolean;
  hint?: string;
  /** Only shown while this multi-select field has a selection. */
  showWhen?: string;
} & (
  | { kind: "select"; options: string[]; selected?: string; locked?: boolean }
  | { kind: "multiselect"; options: string[]; selected: string[]; allowCustom?: boolean }
  | { kind: "text"; value: string }
  | { kind: "year"; value: string }
  | { kind: "verified"; value: string }
  | { kind: "date"; value: string }
  | { kind: "readonly" }
  | { kind: "ipdates" }
);

/** Frequently used "Rest of region" options; free text is also accepted (a single country such as Switzerland is valid). */
export const REGION_DEFAULTS = ["Rest of Europe", "Rest of Globe"];
export const MARKET_GRANULARITY = ["Product type", "Payer", "Procurement", "Molecule"];
export const PRODUCT_GRANULARITY = ["Product", "SKU", "Pack details"];
/** TODO: indications per therapy area come from the back end. Mock suggestions until then; free text is still allowed. */
export const INDICATIONS_BY_TA: Record<string, string[]> = {
  Oncology: ["Breast cancer", "Non-small cell lung cancer", "Multiple myeloma"],
  Immunology: ["Psoriasis", "Crohn's disease", "Ulcerative colitis"],
  Endocrinology: ["Type 2 Diabetes", "Obesity"],
  Cardiovascular: ["Hypertension", "Heart failure"],
};

export const SCOPE_FIELDS: FieldDef[] = [
  { id: "cco-platform", label: "CCO Platform", source: "User Input", kind: "select", options: ["Gx", "AI", "Bio", "GLP-1"] },
  { id: "project-id", label: "Project ID", source: "SANITY", kind: "verified", value: "SANITY-2026-CA01", optional: true },
  { id: "product-source", label: "Product Source", source: "SANITY", kind: "select", options: ["In-house", "BD"], optional: true },
  { id: "molecule", label: "Molecule / Product", source: "SANITY", kind: "text", value: "Semaglutide" },
  { id: "dosage-form", label: "Dosage Form", source: "SANITY", kind: "select", options: ["Pre-filled pen", "Pre-filled syringe", "Vial", "Tablet", "Capsule"] },
  { id: "strength", label: "Strength", source: "SANITY", kind: "select", options: ["0.25 mg", "0.5 mg", "1 mg"] },
  { id: "therapy-area", label: "Therapy Area", source: "SANITY", kind: "select", options: THERAPY_AREAS, selected: "Oncology" },
  { id: "indication", label: "Indication", source: "SANITY", kind: "text", value: "Type 2 Diabetes", hint: "Suggestions follow the therapy area; you can also type your own." },
  { id: "indication-type", label: "Indication type", source: "User Input", kind: "select", options: ["Rare", "Non-rare"] },
  { id: "atc1", label: "ATC1", source: "SANITY", kind: "text", value: "", optional: true },
  { id: "atc2", label: "ATC2", source: "SANITY", kind: "text", value: "", optional: true },
  { id: "atc3", label: "ATC3", source: "SANITY", kind: "text", value: "", optional: true },
  { id: "atc4", label: "ATC4", source: "SANITY", kind: "text", value: "", optional: true, hint: "ATC1 to ATC4 are optional. Fill in what you have; the rest can be mapped from the back end." },
  { id: "nfc-code", label: "NFC Code", source: "SANITY", kind: "select", options: ["NFC1", "NFC2", "NFC3", "NA"] },
  // Country names only. Regions are mapped by back-end rules, so there is no UI for defining them.
  { id: "geography", label: "Country", source: "SANITY", kind: "multiselect", options: ["Canada", "United States", "United Kingdom", "Germany", "France"], selected: ["Canada"], allowCustom: true, hint: "Select countries or type a new one." },
  { id: "rest-of-region", label: "Rest of region", source: "User Input", kind: "multiselect", options: REGION_DEFAULTS, selected: [], allowCustom: true, optional: true, hint: "A region or a single country (e.g. Switzerland, extrapolated from other European markets)." },
  { id: "anchor-market", label: "Anchor / reference market", source: "User Input", kind: "multiselect", options: ["EU5", "US", "Canada", "Japan"], selected: ["EU5"], showWhen: "rest-of-region" },
  { id: "l0-year", label: "L0 Year (Sandoz Launch Year)", source: "User Input", kind: "year", value: "2027", showWhen: "rest-of-region" },
  // Fixed at monthly by default.
  { id: "granularity", label: "Focus time granularity", source: "User Input", kind: "select", options: ["Monthly"], locked: true },
  { id: "start-date", label: "Forecast Start Date", source: "User Input", kind: "date", value: "2026-01-01" },
  { id: "horizon", label: "Forecast Horizon", source: "User Input", kind: "select", options: ["L+3", "L+5", "L+7", "L+10"], selected: "L+10", hint: "The Create Forecast table runs from the start date to launch + 10 years." },
  { id: "market-granularity", label: "Market granularity", source: "User Input", kind: "multiselect", options: MARKET_GRANULARITY, selected: ["Product type", "Payer"] },
  { id: "product-granularity", label: "Product granularity", source: "User Input", kind: "select", options: PRODUCT_GRANULARITY, hint: "Whole product, or SKUs and pack details within it." },
  { id: "scenario", label: "Scenario", source: "SANITY", kind: "select", options: ["Base", "Upside", "Downside"] },
  { id: "volume-definition", label: "Volume Definition", source: "SANITY", kind: "select", options: ["SU", "Units"] },
];

export const LIFECYCLE_FIELDS: FieldDef[] = [
  { id: "product-lifecycle", label: "Product Life cycle", source: "SANITY", kind: "readonly", hint: "Calculated from the Sandoz launch date." },
  { id: "launch-type", label: "Launch Type", source: "User Input", kind: "text", value: "First to file", hint: "Free text: each country uses its own naming." },
  { id: "loe-date", label: "LoE Date (Loss of Exclusivity)", source: "SANITY", kind: "date", value: "2026-11-15" },
  { id: "ip-dates", label: "Scenario-based IP dates (D1 / D2 / D3)", source: "SANITY", kind: "ipdates" },
  { id: "sandoz-launch-date", label: "Sandoz Launch Date", source: "SANITY", kind: "date", value: "2027-01-01", hint: "Decide it from the D1 / D2 / D3 dates for each scenario." },
  { id: "ooe", label: "OoE (Order of Entry)", source: "SANITY", kind: "select", options: ["1st", "2nd", "3rd", "4th+"] },
  { id: "competition", label: "Competition (Number of Competitors)", source: "SANITY", kind: "select", options: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10+"] },
];
