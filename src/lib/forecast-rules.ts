// Pure rules for the Setup and Create Forecast pages (UI review, 7 Dec). No React, so node --test can run them.

/** Create Forecast time window: the setup start date to the launch date + 10 years. Whole calendar years at the end, so the yearly view is complete. */
export type ForecastWindow = { startYear: number; startMonth: number; months: number; endYear: number };
export const DEFAULT_START = "2026-01-01";
export const DEFAULT_LAUNCH = "2027-01-01";
const parse = (iso: string | undefined, fallback: string) => {
  const m = /^(\d{4})-(\d{2})/.exec(iso ?? "") ?? /^(\d{4})-(\d{2})/.exec(fallback)!;
  return { year: +m[1], month: +m[2] - 1 };
};
export const DEFAULT_HORIZON_MONTHS = 240;
export function forecastWindow(start?: string, launch?: string, months?: number): ForecastWindow {
  const s = parse(start, DEFAULT_START), l = parse(launch, DEFAULT_LAUNCH);
  // ponytail: a launch before the start still gets a 10-year tail from the start year. Confirm the rule with the business owner.
  if (months) return { startYear: s.year, startMonth: s.month, months, endYear: s.year + Math.floor((s.month + months - 1) / 12) };
  const endYear = Math.max(l.year, s.year) + 10;
  return { startYear: s.year, startMonth: s.month, months: (endYear - s.year) * 12 + 12 - s.month, endYear };
}

/**
 * Product life cycle, back-calculated from the launch date (read-only in the UI).
 * TODO(business owner): the stage boundaries are an assumption. Initial = no launch date yet; "Before L-3" = more than 3 years
 * before launch; "After L-3" = inside the last 3 years before launch, or launched.
 */
export function lifecycleStage(launch: string | undefined, today: Date = new Date()): "Initial" | "Before L-3" | "After L-3" {
  const t = launch ? Date.parse(launch) : NaN;
  if (Number.isNaN(t)) return "Initial";
  const l3 = new Date(t);
  l3.setUTCFullYear(l3.getUTCFullYear() - 3);
  return today.getTime() < l3.getTime() ? "Before L-3" : "After L-3";
}

/** Methodology, Data source and Rationale: the same three mandatory fields on every assumption. */
export type MethodSource = { methodology: string; dataSource: string; rationale: string };
export const DATA_SOURCES = ["IQVIA / MIDAS", "SANITY", "Local database (e.g. Canadian pharma database)", "Standard library", "Other"];
export function missingMethodFields(v: Partial<MethodSource>): (keyof MethodSource)[] {
  return (["methodology", "dataSource", "rationale"] as const).filter((k) => !v[k]?.trim());
}

/** Scenario-based IP dates: D1 earlier (optimistic), D2 expected (base), D3 delayed. TODO: mapping to be confirmed with the business owner. */
export type IpDate = { date: string; devPos: string; ipPos: string };
export const IP_SCENARIOS = [
  { id: "d1", label: "D1", meaning: "Earlier date (optimistic)" },
  { id: "d2", label: "D2", meaning: "Expected date (base)" },
  { id: "d3", label: "D3", meaning: "Delayed date" },
] as const;
const pos = (v: string) => v.trim() !== "" && Number.isFinite(+v) && +v >= 0 && +v <= 100;
export function validateIpDates(rows: IpDate[]): string[] {
  const errors: string[] = [];
  rows.forEach((r, i) => {
    const n = IP_SCENARIOS[i].label;
    if (!r.date) errors.push(`${n}: enter a date.`);
    if (!pos(r.devPos)) errors.push(`${n}: Development POS must be 0 to 100.`);
    if (!pos(r.ipPos)) errors.push(`${n}: IP POS must be 0 to 100.`);
  });
  const dates = rows.map((r) => r.date);
  if (dates.every(Boolean) && !(dates[0] <= dates[1] && dates[1] <= dates[2])) errors.push("Dates must run D1 ≤ D2 ≤ D3.");
  return errors;
}

/** Personas on the Setup pages: same layout, only the final action differs. */
export type SetupRole = "owner" | "co-owner" | "super-admin";
export const SETUP_ROLES: { id: SetupRole; label: string }[] = [
  { id: "owner", label: "Forecast Owner" }, { id: "co-owner", label: "Co-owner" }, { id: "super-admin", label: "Super admin" },
];
export const toSetupRole = (v: string | null | undefined): SetupRole => (SETUP_ROLES.some((r) => r.id === v) ? (v as SetupRole) : "co-owner");
/** The last Setup step's button: owners hand over to co-owners, everyone else creates the forecast. */
export const finalActionLabel = (role: SetupRole) => (role === "owner" ? "Assign co-owners" : "Create forecast");
/** Only CoE (super-admin) and co-owners add or rename selling units, segments and countries; Owners just select / deselect. */
export const canEditCatalog = (role: SetupRole) => role !== "owner";
/** The CoE (super-admin) alone manages Country Configuration. */
export const isCoE = (role: SetupRole) => role === "super-admin";
export const CATALOG_LOCK_HINT = "Only CoE / co-owners can add or rename";

/** Pasted or uploaded data: one value per month. Many lines = last number on each line (so "Jan 2026,40000" works); one line = every number on it. Headers are skipped. */
export function parseSeries(text: string): number[] {
  const nums = (line: string) => line.split(/[\t,;]/).map((c) => c.trim().replace(/\s/g, "")).filter((c) => c !== "" && Number.isFinite(+c)).map(Number);
  const lines = text.split(/\r?\n/).map(nums).filter((n) => n.length);
  return lines.length === 1 ? lines[0] : lines.map((n) => n[n.length - 1]);
}

/** Market event: name, start date, time to peak, impact and probability. Probability is only collected; it is not applied to the curve yet. */
export type MarketEvent = { name: string; start: string; ttp: string; impact: string; probability: string };
export function validateEvent(e: MarketEvent, launch?: string): string[] {
  const errors: string[] = [];
  if (!e.name.trim()) errors.push("Enter an event name.");
  if (!e.start) errors.push("Enter a start date.");
  else if (launch && e.start < launch) errors.push("Start date can't be before the Sandoz launch date.");
  if (e.impact.trim() === "" || !Number.isFinite(+e.impact)) errors.push("Impact must be a number.");
  if (e.probability.trim() === "" || !Number.isFinite(+e.probability) || +e.probability < 0 || +e.probability > 100) errors.push("Probability must be 0 to 100.");
  return errors;
}
