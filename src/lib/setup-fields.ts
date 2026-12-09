// Field definitions for the Scope and Launch & Lifecycle setup pages (UI review, 7 Dec). Data only, so tests can read them.
import { THERAPY_AREAS } from "./setup-config.ts";

export type FieldDef = {
  id: string;
  label: string;
  source: "User Input" | "SANITY";
  optional?: boolean;
  hint?: string;
  /** Only shown while this field has a value; "id=Yes" requires that exact value. */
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
  | { kind: "dosage"; options: string[] }
);

/** Frequently used "Rest of region" options; free text is also accepted (a single country such as Switzerland is valid). */
export const REGION_DEFAULTS = ["Rest of Europe", "Rest of Global"];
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
  { id: "dosage-strength", label: "Dosage Form & Strength", source: "SANITY", kind: "dosage", options: ["Pre-filled pen", "Pre-filled syringe", "Vial", "Tablet", "Capsule"], hint: "One entry per dosage form and strength, e.g. a pre-filled pen at 0.2 mg and a vial at 10 mg. Add as many as you need." },
  { id: "therapy-area", label: "Therapy Area", source: "SANITY", kind: "select", options: THERAPY_AREAS, selected: "Oncology" },
  { id: "indication", label: "Indication", source: "SANITY", kind: "text", value: "Type 2 Diabetes", hint: "Suggestions follow the therapy area; you can also type your own." },
  { id: "indication-type", label: "Indication type", source: "User Input", kind: "select", options: ["Rare", "Non-rare"] },
  { id: "atc1", label: "ATC1", source: "SANITY", kind: "text", value: "", optional: true },
  { id: "atc2", label: "ATC2", source: "SANITY", kind: "text", value: "", optional: true },
  { id: "atc3", label: "ATC3", source: "SANITY", kind: "text", value: "", optional: true },
  { id: "atc4", label: "ATC4", source: "SANITY", kind: "text", value: "", optional: true, hint: "ATC1 to ATC4 are optional. Fill in what you have; the rest can be mapped from the back end." },
  { id: "nfc1", label: "NFC1", source: "SANITY", kind: "text", value: "", optional: true },
  { id: "nfc2", label: "NFC2", source: "SANITY", kind: "text", value: "", optional: true },
  { id: "nfc3", label: "NFC3", source: "SANITY", kind: "text", value: "", optional: true, hint: "NFC1 to NFC3 are optional. Fill in what you have." },
  // Country names only. Regions are mapped by back-end rules, so there is no UI for defining them.
  { id: "geography", label: "Country", source: "SANITY", kind: "multiselect", options: ["Canada", "United States", "United Kingdom", "Germany", "France"], selected: ["Canada"], allowCustom: true, hint: "Select countries or type a new one." },
  { id: "rest-of-region", label: "Bulk up", source: "User Input", kind: "multiselect", options: REGION_DEFAULTS, selected: [], allowCustom: true, optional: true, hint: "A region or a single country (e.g. Switzerland, extrapolated from other European markets)." },
  { id: "anchor-market", label: "Anchor / reference market", source: "User Input", kind: "multiselect", options: ["EU5", "US", "Canada", "Japan"], selected: ["EU5"], showWhen: "rest-of-region" },
  { id: "l0-year", label: "L0 Year (Sandoz Launch Year)", source: "User Input", kind: "year", value: "2027", showWhen: "rest-of-region" },
  { id: "granularity", label: "Forecast time granularity", source: "User Input", kind: "select", options: ["Monthly", "Yearly"] },
  { id: "start-date", label: "Model Start Date", source: "User Input", kind: "date", value: "2026-01-01" },
  { id: "horizon-months", label: "Forecast Horizon (months)", source: "User Input", kind: "year", value: "240", hint: "Default 240 months (20 years) from the start date. The input sheet can change it." },
  { id: "volume-definition", label: "Volume Definition", source: "SANITY", kind: "select", options: ["SU", "Units", "kg"] },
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
