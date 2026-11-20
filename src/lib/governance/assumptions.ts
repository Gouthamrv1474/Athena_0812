// Reference data behind the governance task screens: the forecast assumptions Countries can change,
// who the people are, and the catalogues (scenarios, gap items, QA checks). All figures are illustrative.

export type AssumptionGroup = "Market" | "Pricing & GTN" | "Share & uptake" | "Launch & supply";

export type AssumptionDef = {
  id: string;
  group: AssumptionGroup;
  label: string;
  unit: string;
  baseline: number;
  step: number;
  /** Effect on 2031 net sales (USD m) of a one-unit change at 100% weight. Illustrative. */
  sensitivity: number;
  /** Largest believable change in one cycle (used by the plausibility check). */
  maxDelta: number;
  hint: string;
};

export const ASSUMPTIONS: AssumptionDef[] = [
  { id: "market-growth", group: "Market", label: "Market volume growth (CAGR 2026–31)", unit: "%", baseline: 4.2, step: 0.1, sensitivity: 9, maxDelta: 3, hint: "Underlying volume growth of the molecule market" },
  { id: "retail-share", group: "Market", label: "Retail channel share of volume", unit: "%", baseline: 30, step: 1, sensitivity: 1.4, maxDelta: 10, hint: "Share of volume through retail pharmacy" },
  { id: "tender-discount", group: "Pricing & GTN", label: "Hospital tender discount vs. list", unit: "%", baseline: 35, step: 0.5, sensitivity: -3.1, maxDelta: 15, hint: "Average discount won in hospital tenders" },
  { id: "peak-share", group: "Share & uptake", label: "Peak market share", unit: "%", baseline: 22, step: 0.5, sensitivity: 11, maxDelta: 8, hint: "Sandoz share of the molecule market at peak" },
  { id: "time-to-peak", group: "Share & uptake", label: "Time to peak share", unit: "years", baseline: 4, step: 0.5, sensitivity: -9, maxDelta: 2, hint: "Years from launch to peak share" },
  { id: "launch-delay", group: "Launch & supply", label: "Launch delay vs. plan", unit: "months", baseline: 0, step: 1, sensitivity: -8, maxDelta: 6, hint: "Slip against the planned launch date" },
];

export const ASSUMPTION_MAP: Record<string, AssumptionDef> = Object.fromEntries(ASSUMPTIONS.map((a) => [a.id, a]));

export type Country = { code: string; name: string; region: string; weight: number; lead: string; coleads: string[] };

export const COUNTRIES: Country[] = [
  { code: "DE", name: "Germany", region: "Western & Central Europe", weight: 0.3, lead: "Claire Dupont", coleads: ["Matteo Rossi", "Anna Weber"] },
  { code: "FR", name: "France", region: "Western & Central Europe", weight: 0.25, lead: "Jean-Paul Moreau", coleads: ["Camille Roux"] },
  { code: "IT", name: "Italy", region: "Western & Central Europe", weight: 0.18, lead: "Giulia Bianchi", coleads: ["Marco Ferri"] },
  { code: "ES", name: "Spain", region: "Western & Central Europe", weight: 0.15, lead: "Lucia Navarro", coleads: ["Diego Prieto"] },
  { code: "UK", name: "United Kingdom", region: "Western & Central Europe", weight: 0.12, lead: "Oliver Grant", coleads: ["Hannah Cole"] },
];

export const COUNTRY_MAP: Record<string, Country> = Object.fromEntries(COUNTRIES.map((c) => [c.code, c]));

/** The country the "Country Team (Editor Lead / Co-lead)" demo users belong to. Other countries appear as submitted by their own teams. */
export const OWN_COUNTRY = "DE";

export type Proposal = { value: number; evidence: string; by: string };
export type Review = { status: "accepted" | "rejected"; comment: string };

/** Sample country submissions used by "Fill with demo data". */
export const DEMO_PROPOSALS: Record<string, Record<string, Proposal>> = {
  DE: {
    "tender-discount": { value: 42, evidence: "National payer tender results Q3 2026 (attached dossier)", by: "Matteo Rossi" },
    "retail-share": { value: 33, evidence: "Pharmacy audit Q3 2026: retail share up 3 pts after rebate changes", by: "Anna Weber" },
  },
  FR: {
    "launch-delay": { value: 3, evidence: "National pricing committee: listing moved to Q2 2027", by: "Camille Roux" },
    "peak-share": { value: 20, evidence: "Competitor biosimilar entry brought forward by two months", by: "Camille Roux" },
  },
  IT: {
    "time-to-peak": { value: 4.5, evidence: "Regional tender calendar: staggered awards across 2027", by: "Marco Ferri" },
  },
};

export const PEOPLE = {
  owners: ["Nalina Sen", "Shekhar Raghupati", "Rishabh Kumar", "Jaskeerat Singh"],
  coe: ["Dr. Gaurav Verma", "Anjali M.", "Shivam P."],
  smes: ["Pricing SME (Germany)", "Market access SME (France)", "Tender SME (Italy)", "Epidemiology SME (Global)"],
};

export const SCENARIOS: { id: string; label: string; multiplier: number; note: string }[] = [
  { id: "base", label: "Base case", multiplier: 1, note: "Most likely outcome" },
  { id: "upside", label: "Upside", multiplier: 1.15, note: "Faster uptake, favourable tenders" },
  { id: "downside", label: "Downside", multiplier: 0.8, note: "Slower uptake, price erosion" },
  { id: "delay", label: "Delayed launch (+6 months)", multiplier: 0.9, note: "Regulatory or supply slip" },
  { id: "price", label: "Price pressure (-8% net price)", multiplier: 0.92, note: "Tender and rebate pressure" },
  { id: "competitor", label: "Early competitor entry", multiplier: 0.88, note: "Rival launches ahead of plan" },
];

export const GAP_ITEMS: { id: string; label: string }[] = [
  { id: "epi", label: "Epidemiology and diagnosed pool" },
  { id: "analogs", label: "Analog product set" },
  { id: "price", label: "Price and gross-to-net benchmarks" },
  { id: "competitor", label: "Competitor pipeline and timing" },
  { id: "launch", label: "Launch timing and supply" },
];

export const GAP_STATUSES = ["Available", "Gap — source data", "Gap — SME needed"] as const;

export const METHODS = ["Analogue curve", "Attribute-based", "Out-of-the-box (OOE)", "Custom"] as const;

export const TRIGGERS = ["Yearly regular update", "Business development event", "Project milestone change", "Launch timing change", "Regulatory or market-access change", "Competitor event"] as const;

export const QA_CHECKS: Record<"model" | "consolidation", { id: string; label: string }[]> = {
  model: [
    { id: "volume", label: "Volume build reconciles to the market model" },
    { id: "ranges", label: "Probability ranges are ordered (P10 < P50 < P90)" },
    { id: "gtn", label: "Gross-to-net waterfall ties to the price inputs" },
    { id: "launch", label: "Launch timing is consistent with the plan" },
  ],
  consolidation: [
    { id: "evidence", label: "Every change has documented evidence" },
    { id: "range", label: "Changes are within a plausible range for one cycle" },
    { id: "rollup", label: "Country inputs consolidate to the global view" },
    { id: "units", label: "Units and currency are consistent" },
    { id: "baseline", label: "Baseline matches the current Source of Truth" },
  ],
};

export const round1 = (n: number) => Math.round(n * 10) / 10;

export function fmtValue(def: AssumptionDef, v: number) {
  return `${v}${def.unit === "%" ? "%" : ` ${def.unit}`}`;
}

/** Effect on 2031 net sales (USD m) of moving an assumption from `from` to `to`, at a country weight (1 = global). */
export function impactOf(def: AssumptionDef, from: number, to: number, weight = 1) {
  return round1((to - from) * def.sensitivity * weight);
}

export function fmtImpact(n: number) {
  if (n === 0) return "$0.0M";
  return `${n > 0 ? "+" : "-"}$${Math.abs(n).toFixed(1)}M`;
}
