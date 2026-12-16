/**
 * Series for the Scenario Comparison screen.
 *
 * This app has no database and no assumption tables. Forecast inputs,
 * assumptions, and outputs live as static TypeScript (forecast-data.ts and
 * the persona dashboards). These curves are illustrative shapes so the
 * comparison UI can filter by KPI, country, Selling unit, channel, and year.
 */

export const FY_MIN = 2024;
export const FY_MAX = 2041;
/** Latest year treated as actuals. Later years exist only on the initiative. */
export const ACTUALS_THROUGH = 2026;

export type KpiId = "leq" | "net-sales" | "volume" | "gross";
export type Grain = "year" | "month";
export type SeriesMode = "actual" | "ini";

export type KpiOption = {
  id: KpiId;
  label: string;
  axis: "k" | "m";
};

export const KPI_OPTIONS: KpiOption[] = [
  { id: "leq", label: "Market volume", axis: "k" },
  { id: "volume", label: "Sandoz volume", axis: "k" },
  { id: "net-sales", label: "Net sales", axis: "m" },
  { id: "gross", label: "Gross sales", axis: "m" },
];

export const COUNTRIES = [
  { id: "br", name: "Brazil", flag: "🇧🇷", factor: 1 },
  { id: "us", name: "United States", flag: "🇺🇸", factor: 1.15 },
  { id: "de", name: "Germany", flag: "🇩🇪", factor: 0.72 },
  { id: "gb", name: "United Kingdom", flag: "🇬🇧", factor: 0.54 },
  { id: "fr", name: "France", flag: "🇫🇷", factor: 0.61 },
  { id: "ca", name: "Canada", flag: "🇨🇦", factor: 0.4 },
  { id: "jp", name: "Japan", flag: "🇯🇵", factor: 0.68 },
  { id: "au", name: "Australia", flag: "🇦🇺", factor: 0.36 },
  { id: "it", name: "Italy", flag: "🇮🇹", factor: 0.48 },
  { id: "es", name: "Spain", flag: "🇪🇸", factor: 0.44 },
];

/** Roll-up of every country on the chart. */
export const ALL_COUNTRIES_ID = "all";

export const COUNTRY_OPTIONS = [
  { id: ALL_COUNTRIES_ID, name: "All countries", flag: "", factor: 0 },
  ...COUNTRIES,
];

export const LEQ_FORMS = [
  { id: "iv-sc", name: "LEQ (IV & SC)", factor: 1 },
  { id: "iv", name: "LEQ (IV)", factor: 0.58 },
  { id: "sc", name: "LEQ (SC)", factor: 0.42 },
];

export const SKUS = [
  { id: "10mg", name: "Selling unit 1 - 10mg Oral", factor: 0.34 },
  { id: "25mg", name: "Selling unit 2 - 25mg Vial", factor: 0.28 },
  { id: "50mg", name: "Selling unit 3 - 50mg Prefilled", factor: 0.23 },
  { id: "100mg", name: "Selling unit 4 - 100mg Infusion", factor: 0.15 },
];

/** Product-type routes from Market Segmentation. Weights differ so the chart follows the selected channel. */
export const CHANNELS = [
  { id: "retail", name: "Retail", factor: 0.65 },
  { id: "hospital", name: "Hospital", factor: 0.35 },
];

/** KPI Analysis segmentation: product type and payer. */
export const SEGMENTS = [
  { id: "retail", name: "Retail", factor: 0.65 },
  { id: "hospital", name: "Hospital", factor: 0.35 },
  { id: "public", name: "Public", factor: 0.42 },
  { id: "private", name: "Private", factor: 0.33 },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export type ComparisonPoint = {
  label: string;
  year: number;
  base: number | null;
  current: number | null;
  downside: number | null;
  upside: number | null;
  published: number | null;
  actual: number | null;
  compare: number | null;
  /** Named cases compared with Base case. */
  cases: Record<string, number>;
};

/** Net sales or gross sales gap that the Forecast Owner escalates. */
export const SALES_GAP_THRESHOLD = 0.05;

export type ComparisonEvent = { year: number; label: string };

export const COMPARISON_EVENTS: ComparisonEvent[] = [
  { year: ACTUALS_THROUGH, label: "Actuals end" },
  { year: 2027, label: "Launch" },
  { year: 2029, label: "New entrant" },
];

export type ForecastDriver = {
  group: string;
  where: string;
  from: string;
  to: string;
  href: string;
};

export type ForecastVersion = {
  id: string;
  name: string;
  author: string;
  role: string;
  date: string;
  status: "Draft" | "Submitted to global" | "Published";
  /** 1 = full country draft. 0 = the published CoE baseline. */
  scale: number;
  note: string;
};

/** Versions stay in the user's forecast until someone submits the draft to the global team. */
export const FORECAST_VERSIONS: ForecastVersion[] = [
  {
    id: "v3",
    name: "Version 3",
    author: "You",
    role: "Country",
    date: "3 November 2026",
    status: "Draft",
    scale: 1,
    note: "Latest country iteration. Saved in your forecast.",
  },
  {
    id: "v2",
    name: "Version 2",
    author: "Ana Costa",
    role: "Region",
    date: "1 November 2026",
    status: "Draft",
    scale: 0.55,
    note: "Region iteration. Saved in your forecast.",
  },
  {
    id: "v1",
    name: "Version 1",
    author: "FC CoE",
    role: "CoE",
    date: "20 October 2026",
    status: "Published",
    scale: 0,
    note: "Central baseline. This is the published version.",
  },
];

export function forecastVersion(id: string) {
  return FORECAST_VERSIONS.find((version) => version.id === id) ?? FORECAST_VERSIONS[0];
}

export type InputStepId = "market" | "events" | "segment" | "launch" | "demand" | "price";
export type AssumptionUnit = "percent" | "number" | "months" | "mg" | "days" | "currency" | "text";

/** Same steps as the forecast input screens. */
export const INPUT_FLOW: { id: InputStepId; label: string; detail: string }[] = [
  { id: "market", label: "Market Estimation", detail: "Epidemiology funnel, volume baseline, and the trending method" },
  { id: "events", label: "Market Events", detail: "Event name, start date, TTP, impact, and category" },
  { id: "segment", label: "Market Segmentation", detail: "Retail and Hospital channels, plus payer mix" },
  { id: "launch", label: "Launch Details", detail: "LoE date, Sandoz launch date, OoE, and competition" },
  { id: "demand", label: "Demand Estimation", detail: "GX/Bio penetration and Sandoz share" },
  { id: "price", label: "Revenue Estimation", detail: "Originator Benchmark" },
];

export type AssumptionCompareRow = {
  id: string;
  stepId: InputStepId;
  assumption: string;
  detail: string;
  country: string;
  year: number;
  period: string;
  where: string;
  base: number;
  baseLabel?: string;
  unit: AssumptionUnit;
  cases: Record<string, number>;
  caseLabels?: Record<string, string>;
  rationale: string;
  suggestedBy: string;
};

export const ASSUMPTION_YEARS = [2026, 2027, 2028];

type CaseKey = "downside" | "upside" | "base-v31" | "base-v32" | "early-access";

function scenarioValues(base: number, updates: Partial<Record<CaseKey, number>>) {
  return {
    downside: updates.downside ?? base,
    upside: updates.upside ?? base,
    "base-v31": updates["base-v31"] ?? base,
    "base-v32": updates["base-v32"] ?? base,
    "early-access": updates["early-access"] ?? base,
  };
}

const ASSUMPTION_CATALOG: {
  key: string;
  stepId: InputStepId;
  assumption: string;
  detail: string;
  unit: AssumptionUnit;
  base: number;
  baseLabel?: string;
}[] = [
  { key: "historical-volume", stepId: "market", assumption: "Historical Market Volume", detail: "Volume", unit: "percent", base: 90 },
  { key: "custom-baseline", stepId: "market", assumption: "Custom Baseline (Units)", detail: "Volume", unit: "number", base: 56343 },
  { key: "prevalence", stepId: "market", assumption: "Prevalent / Incidence Population", detail: "Epidemiology", unit: "number", base: 90000 },
  { key: "dx", stepId: "market", assumption: "Dx Rate", detail: "Epidemiology", unit: "percent", base: 90 },
  { key: "tx", stepId: "market", assumption: "Tx Rate", detail: "Epidemiology", unit: "percent", base: 70 },
  { key: "eligibility", stepId: "market", assumption: "Eligibility %", detail: "Epidemiology", unit: "percent", base: 90 },
  { key: "dosage", stepId: "market", assumption: "Dosage (units/day)", detail: "Epidemiology", unit: "number", base: 300 },
  { key: "dot", stepId: "market", assumption: "DoT (# of days)", detail: "Epidemiology", unit: "days", base: 365 },
  { key: "compliance", stepId: "market", assumption: "Compliance (%)", detail: "Epidemiology", unit: "percent", base: 90 },
  { key: "algorithm", stepId: "market", assumption: "Trending Algorithm", detail: "Volume", unit: "text", base: 0, baseLabel: "Linear" },
  { key: "yoy", stepId: "market", assumption: "Custom YOY Growth", detail: "Volume", unit: "percent", base: 0 },
  { key: "event", stepId: "events", assumption: "Event Name", detail: "Market event", unit: "text", base: 0, baseLabel: "Class share shift" },
  { key: "category", stepId: "events", assumption: "Category", detail: "Market event", unit: "text", base: 0, baseLabel: "Class expansion" },
  { key: "start", stepId: "events", assumption: "Start Date", detail: "Market event", unit: "text", base: 0, baseLabel: "30-01-2026" },
  { key: "ttp", stepId: "events", assumption: "TTP", detail: "Market event", unit: "months", base: 12 },
  { key: "impact", stepId: "events", assumption: "Impact", detail: "Market event", unit: "percent", base: 60 },
  { key: "retail", stepId: "segment", assumption: "Retail", detail: "Product type", unit: "percent", base: 35 },
  { key: "hospital", stepId: "segment", assumption: "Hospital", detail: "Product type", unit: "percent", base: 35 },
  { key: "public", stepId: "segment", assumption: "Public", detail: "Payer", unit: "percent", base: 35 },
  { key: "private", stepId: "segment", assumption: "Private", detail: "Payer", unit: "percent", base: 35 },
  { key: "loe", stepId: "launch", assumption: "LoE Date", detail: "Launch", unit: "text", base: 0, baseLabel: "30-01-2032" },
  { key: "sandoz-launch", stepId: "launch", assumption: "Sandoz Launch Date", detail: "Launch", unit: "text", base: 0, baseLabel: "30-06-2026" },
  { key: "ooe", stepId: "launch", assumption: "OoE", detail: "Launch", unit: "percent", base: 35 },
  { key: "competition", stepId: "launch", assumption: "Competition Scenario", detail: "Launch", unit: "percent", base: 35 },
  { key: "penetration", stepId: "demand", assumption: "GX/Bio Penetration", detail: "Demand", unit: "percent", base: 35 },
  { key: "share", stepId: "demand", assumption: "Sandoz Share", detail: "Demand", unit: "percent", base: 35 },
  { key: "originator", stepId: "price", assumption: "Originator list Price", detail: "Price", unit: "currency", base: 2500 },
  { key: "list-discount", stepId: "price", assumption: "List price discount vs originator", detail: "Price", unit: "percent", base: 40 },
  { key: "net-discount", stepId: "price", assumption: "Sandoz list to net discount", detail: "Price", unit: "percent", base: 25 },
];

function catalogRows(
  country: string,
  countryKey: string,
  year: number,
  edits: Record<string, { base?: number; values?: Partial<Record<CaseKey, number>>; labels?: Partial<Record<CaseKey, string>>; rationale: string; suggestedBy: string }>,
): AssumptionCompareRow[] {
  return ASSUMPTION_CATALOG.map((item) => {
    const edit = edits[item.key];
    const base = edit?.base ?? item.base;
    const baseLabel = item.unit === "text" ? (item.key === "start" ? `30-01-${year}` : item.key === "sandoz-launch" ? `30-06-${year}` : item.baseLabel) : undefined;
    return {
      id: `${countryKey}-${year}-${item.key}`,
      stepId: item.stepId,
      assumption: item.assumption,
      detail: item.detail,
      country,
      year,
      period: String(year),
      where: String(year),
      base,
      baseLabel,
      unit: item.unit,
      cases: scenarioValues(base, edit?.values ?? {}),
      caseLabels: edit?.labels,
      rationale: edit?.rationale ?? "",
      suggestedBy: edit?.suggestedBy ?? "",
    };
  });
}

const analyst = "Emily Carter";
const globalTeam = "Michael Hayes";
const countryForecaster = "Daniel Brooks";

/** Every input from the forecast screens. Only edited rows carry a rationale and a name. */
export const ASSUMPTION_ROWS: AssumptionCompareRow[] = [
  ...catalogRows("United States", "us", 2026, {
    prevalence: { values: { upside: 94000 }, rationale: "Upside uses a larger treated population.", suggestedBy: analyst },
    algorithm: { labels: { upside: "ARIMA" }, rationale: "Upside switches the volume trend from Linear to ARIMA.", suggestedBy: analyst },
    yoy: { values: { upside: 4 }, rationale: "Custom year-on-year growth applied in the upside.", suggestedBy: analyst },
    dot: { values: { downside: 300 }, rationale: "Downside shortens days of therapy.", suggestedBy: analyst },
    compliance: { values: { downside: 82 }, rationale: "Lower persistence assumed in the downside.", suggestedBy: analyst },
    ttp: { values: { upside: 9 }, rationale: "Faster time to peak after the tender.", suggestedBy: globalTeam },
    impact: { values: { upside: 70, downside: 50 }, rationale: "Event impact revised for the upside and downside.", suggestedBy: globalTeam },
    category: { labels: { downside: "Guideline change" }, rationale: "Downside files the event under a guideline change.", suggestedBy: globalTeam },
    start: { labels: { upside: "30-06-2026" }, rationale: "Event start moved later in the upside.", suggestedBy: globalTeam },
    share: { base: 50, values: { upside: 70, downside: 40 }, rationale: "Market share grows with the case: downside 40%, base 50%, upside 70%.", suggestedBy: countryForecaster },
    originator: { values: { upside: 2525, downside: 2475 }, rationale: "Originator list price updated for the case.", suggestedBy: countryForecaster },
    "list-discount": { values: { upside: 41, downside: 39 }, rationale: "List price discount versus the originator revised for the case.", suggestedBy: countryForecaster },
  }),
  ...catalogRows("United States", "us", 2027, {
    dx: { values: { upside: 95 }, rationale: "Higher diagnosis rate from expanded screening.", suggestedBy: analyst },
    eligibility: { values: { downside: 80 }, rationale: "Tighter eligibility in the downside.", suggestedBy: countryForecaster },
    retail: { values: { upside: 42 }, rationale: "More volume routed through retail.", suggestedBy: globalTeam },
    penetration: { values: { upside: 44, downside: 30 }, rationale: "Biosimilar penetration follows the scenario curve.", suggestedBy: countryForecaster },
    share: { base: 50, values: { upside: 70, downside: 40 }, rationale: "2027 market share keeps the growth range: downside 40%, base 50%, upside 70%.", suggestedBy: countryForecaster },
    "net-discount": { values: { upside: 26 }, rationale: "Sandoz list to net discount raised in the upside.", suggestedBy: globalTeam },
  }),
  ...catalogRows("United States", "us", 2028, {
    dosage: { values: { upside: 360 }, rationale: "Higher average dose in the upside.", suggestedBy: analyst },
    hospital: { values: { downside: 28 }, rationale: "Hospital mix reduced in the downside.", suggestedBy: countryForecaster },
    loe: { labels: { upside: "30-06-2033" }, rationale: "Loss of exclusivity moved out.", suggestedBy: globalTeam },
    competition: { values: { downside: 25 }, rationale: "Fewer competitor packs in the downside.", suggestedBy: countryForecaster },
    share: { base: 50, values: { upside: 70, downside: 40 }, rationale: "Share holds the 2027 growth range after launch: downside 40%, base 50%, upside 70%.", suggestedBy: analyst },
  }),
  ...catalogRows("Germany", "de", 2026, {
    dx: { values: { upside: 95 }, rationale: "Higher diagnosis rate in the German upside.", suggestedBy: countryForecaster },
    share: { base: 50, values: { upside: 70, downside: 40 }, rationale: "Market share grows with the case: downside 40%, base 50%, upside 70%.", suggestedBy: analyst },
  }),
];

export function assumptionsForVersion(_versionId: string) {
  return ASSUMPTION_ROWS;
}

/** Edits on this draft. Illustrative, same story as the reviewer list. */
export const FORECAST_DRIVERS: ForecastDriver[] = [
  {
    group: "Market Estimation",
    where: "Germany Dx Rate, 2027",
    from: "55%",
    to: "63%",
    href: "/forecast/sdz-ustekinumab/market-estimation",
  },
  {
    group: "Demand & Price",
    where: "Canada Sandoz share, 2034",
    from: "18%",
    to: "24%",
    href: "/forecast/sdz-ustekinumab/launch-details",
  },
  {
    group: "Demand & Price",
    where: "Japan Sandoz TPC, Selling unit 1 - 10mg Oral, 2037",
    from: "100",
    to: "91",
    href: "/forecast/sdz-ustekinumab/demand",
  },
];

export function kpiOption(id: KpiId) {
  return KPI_OPTIONS.find((kpi) => kpi.id === id) ?? KPI_OPTIONS[0];
}

export function chartTitle(id: KpiId, grain: Grain) {
  const period = grain === "year" ? "Yearly" : "Monthly";
  return `${kpiOption(id).label} (${period})`;
}

function sliceFactor(sliceId: string, sliceIds?: string[]) {
  if (sliceIds && sliceIds.length > 0) {
    const total = SKUS.filter((item) => sliceIds.includes(item.id)).reduce((sum, item) => sum + item.factor, 0);
    return total || 1;
  }
  return (
    LEQ_FORMS.find((item) => item.id === sliceId)?.factor ??
    SKUS.find((item) => item.id === sliceId)?.factor ??
    1
  );
}

function channelFactor(channelId: string) {
  return SEGMENTS.find((item) => item.id === channelId)?.factor ?? CHANNELS.find((item) => item.id === channelId)?.factor ?? 1;
}

export function countryById(countryId: string) {
  return COUNTRY_OPTIONS.find((country) => country.id === countryId);
}

function countryFactor(countryId: string) {
  if (countryId === ALL_COUNTRIES_ID) {
    return COUNTRIES.reduce((sum, country) => sum + country.factor, 0);
  }
  return COUNTRIES.find((country) => country.id === countryId)?.factor ?? 1;
}

type SeriesKind = "base" | "current" | "actual" | "downside" | "upside" | "published";

/** Demo years where an assumption was edited. Current sits above Base in these years. */
const UPDATE_BUMP: Record<number, number> = {
  2027: 1.08,
  2029: 1.06,
  2031: 1.07,
  2034: 1.05,
  2037: 1.09,
};
function caseMultiplier(year: number, which: SeriesKind) {
  const progress = year >= 2027 ? Math.min(1, (year - 2027) / (FY_MAX - 2027)) : 0;
  if (which === "base") return 1;
  if (which === "actual") return 0.955;
  if (which === "published") return year >= 2027 ? 1 + 0.03 * progress : 1;
  if (which === "current") return year >= 2027 ? 1 + 0.12 * progress : 0.995;
  if (which === "downside") return year >= 2027 ? 1 - 0.1 * progress : 0.99;
  return year >= 2027 ? 1 + 0.18 * progress : 1.01;
}

function yearlyValue(year: number, kpi: KpiId, factor: number, which: SeriesKind) {
  const t = (year - FY_MIN) / (FY_MAX - FY_MIN);
  const eased = 1 - Math.exp(-2.15 * t);
  let raw: number;

  if (kpi === "leq" || kpi === "volume") {
    const peak = kpi === "leq" ? 25500 : 18200;
    raw = (700 + (peak - 700) * eased) * factor;
  } else {
    const peak = kpi === "net-sales" ? 26_000_000 : 34_000_000;
    raw = peak * Math.pow(Math.max(t, 0.02), 1.18) * factor;
  }

  if (year === 2032) raw *= kpi === "leq" ? 0.97 : 0.9;
  if (year === 2033) raw *= kpi === "leq" ? 0.99 : 0.95;

  return raw * caseMultiplier(year, which);
}

function monthShare(monthIndex: number) {
  const weights = MONTHS.map((_, month) => 0.72 + 0.28 * Math.sin(((month + 1) / 12) * Math.PI * 2) ** 2);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return weights[monthIndex] / total;
}

function rawYearValue(year: number, kpi: KpiId, factor: number) {
  const t = (year - FY_MIN) / (FY_MAX - FY_MIN);
  const eased = 1 - Math.exp(-2.15 * t);
  let raw: number;
  if (kpi === "leq" || kpi === "volume") {
    const peak = kpi === "leq" ? 25500 : 18200;
    raw = (700 + (peak - 700) * eased) * factor;
  } else {
    const peak = kpi === "net-sales" ? 26_000_000 : 34_000_000;
    raw = peak * Math.pow(Math.max(t, 0.02), 1.18) * factor;
  }
  if (year === 2032) raw *= kpi === "leq" ? 0.97 : 0.9;
  if (year === 2033) raw *= kpi === "leq" ? 0.99 : 0.95;
  return raw;
}

function seriesValue(
  year: number,
  kpi: KpiId,
  factor: number,
  which: SeriesKind,
  _mode: SeriesMode,
  draftScale = 1,
) {
  if (which === "current") {
    const published = caseMultiplier(year, "published");
    const current = caseMultiplier(year, "current");
    return rawYearValue(year, kpi, factor) * (published + (current - published) * draftScale) * (UPDATE_BUMP[year] ?? 1);
  }
  return yearlyValue(year, kpi, factor, which);
}

/** Scenarios in the same structure use the same drivers, so their bridge can be compared. */
export const SCENARIO_STRUCTURES = {
  commercial: { name: "Commercial case", detail: "Sandoz share, price, event impact, and uptake" },
  base: { name: "Base revision", detail: "Sandoz share and price" },
  launch: { name: "Launch timing", detail: "Launch date, competitor timing, and the uptake curve" },
} as const;

export type ScenarioStructureId = keyof typeof SCENARIO_STRUCTURES;

export const FORECAST_CASES = [
  { id: "downside", name: "Downside", color: "var(--chart-5)", structure: "commercial" },
  { id: "upside", name: "Upside", color: "var(--chart-3)", structure: "commercial" },
  { id: "base-v31", name: "Base case v3.1", color: "var(--color-navy-400)", structure: "base" },
  { id: "base-v32", name: "Base case v3.2", color: "var(--color-gold-700)", structure: "base" },
  { id: "early-access", name: "Upside: Early Access", color: "var(--chart-1)", structure: "launch" },
] as const;

export function scenariosShareStructure(leftId: string, rightId: string) {
  const left = FORECAST_CASES.find((item) => item.id === leftId);
  const right = FORECAST_CASES.find((item) => item.id === rightId);
  return Boolean(left && right && left.structure === right.structure);
}

function caseShape(year: number, id: string) {
  const span = (start: number) => (year >= start ? Math.min(1, (year - start) / (FY_MAX - start)) : 0);
  const progress = span(2027);
  const early = span(2025);
  if (id === "downside") return year >= 2027 ? 1 - 0.14 * progress : 0.985;
  if (id === "upside") return year >= 2027 ? 1 + 0.16 * progress : 1.01;
  if (id === "base-v31") return year >= 2027 ? 1 + 0.035 * progress : 1;
  if (id === "base-v32") return year >= 2027 ? 1 + 0.08 * progress : 1.005;
  return 1 + 0.22 * early;
}

function caseValues(year: number, kpi: KpiId, factor: number) {
  const raw = rawYearValue(year, kpi, factor);
  return Object.fromEntries(FORECAST_CASES.map((item) => [item.id, raw * caseShape(year, item.id)]));
}

export function buildComparisonSeries({
  kpi,
  countryId,
  compareCountryId,
  sliceId,
  sliceIds,
  channelId = "retail",
  grain,
  mode,
  startYear,
  endYear,
  draftScale = 1,
}: {
  kpi: KpiId;
  countryId: string;
  compareCountryId?: string;
  sliceId: string;
  sliceIds?: string[];
  channelId?: string;
  grain: Grain;
  mode: SeriesMode;
  startYear: number;
  endYear: number;
  draftScale?: number;
}): ComparisonPoint[] {
  const factor = countryFactor(countryId) * sliceFactor(sliceId, sliceIds) * channelFactor(channelId);
  const compareFactor =
    compareCountryId && compareCountryId !== countryId
      ? countryFactor(compareCountryId) * sliceFactor(sliceId, sliceIds) * channelFactor(channelId)
      : null;
  const start = Math.max(FY_MIN, Math.min(startYear, endYear));
  const end = Math.min(FY_MAX, Math.max(startYear, endYear));
  const points: ComparisonPoint[] = [];

  for (let year = start; year <= end; year += 1) {
    const baseYear = yearlyValue(year, kpi, factor, "base");
    const currentYear = seriesValue(year, kpi, factor, "current", mode, draftScale);
    const downsideYear = seriesValue(year, kpi, factor, "downside", mode);
    const upsideYear = seriesValue(year, kpi, factor, "upside", mode);
    const publishedYear = seriesValue(year, kpi, factor, "published", mode);
    const compareYear =
      compareFactor == null ? null : seriesValue(year, kpi, compareFactor, "current", mode, draftScale);
    const actualYear = mode === "actual" && year <= ACTUALS_THROUGH ? yearlyValue(year, kpi, factor, "actual") : null;
    const cases = caseValues(year, kpi, factor);

    if (grain === "year") {
      points.push({
        label: `FY ${year}`,
        year,
        base: baseYear,
        current: currentYear,
        downside: downsideYear,
        upside: upsideYear,
        published: publishedYear,
        actual: actualYear,
        compare: compareYear,
        cases,
      });
      continue;
    }

    for (let month = 0; month < 12; month += 1) {
      const share = monthShare(month);
      const scale = (value: number | null) => (value == null ? null : value * share);
      points.push({
        label: `${MONTHS[month]} ${String(year).slice(2)}`,
        year,
        base: baseYear * share,
        current: scale(currentYear),
        downside: scale(downsideYear),
        upside: scale(upsideYear),
        published: scale(publishedYear),
        actual: scale(actualYear),
        compare: scale(compareYear),
        cases: Object.fromEntries(Object.entries(cases).map(([id, value]) => [id, value * share])),
      });
    }
  }

  return points;
}

export type BridgeDimension = "Numerical assumption" | "Timings" | "Shape of curve";

export type BridgeBar = {
  id: string;
  label: string;
  dimension: BridgeDimension | "Total";
  kind: "start" | "step" | "end";
  value: number;
  hidden: number;
  amount: number;
};

const BRIDGE_STEPS: { id: string; label: string; dimension: BridgeDimension }[] = [
  { id: "baseline", label: "Baseline Market", dimension: "Numerical assumption" },
  { id: "expansion", label: "Market Expansion", dimension: "Numerical assumption" },
  { id: "penetration", label: "GX/Bio Penetration", dimension: "Numerical assumption" },
  { id: "launch", label: "Launch Date", dimension: "Timings" },
  { id: "share", label: "Sandoz Share", dimension: "Numerical assumption" },
  { id: "pricing-gtn", label: "Pricing/GTN", dimension: "Numerical assumption" },
];

/** Share of the gap explained by each dimension. Missing steps stay at zero. */
const CASE_BRIDGE_SHARE: Record<string, Record<string, number>> = {
  downside: { baseline: 0.2, expansion: 0.15, penetration: 0.18, launch: 0.1, share: 0.22, "pricing-gtn": 0.15 },
  upside: { baseline: 0.18, expansion: 0.16, penetration: 0.22, launch: 0.1, share: 0.2, "pricing-gtn": 0.14 },
  "base-v31": { baseline: 0.35, share: 0.4, "pricing-gtn": 0.25 },
  "base-v32": { baseline: 0.25, expansion: 0.2, share: 0.3, "pricing-gtn": 0.25 },
  "early-access": { expansion: 0.15, penetration: 0.2, launch: 0.35, share: 0.18, "pricing-gtn": 0.12 },
};

function bridgeAnchor(id: string, label: string, total: number, kind: "start" | "end"): BridgeBar {
  return {
    id,
    label,
    dimension: "Total",
    kind,
    value: total,
    hidden: Math.min(0, total),
    amount: Math.abs(total),
  };
}

function bridgeStep(id: string, label: string, dimension: BridgeDimension, cursor: number, value: number): BridgeBar {
  return {
    id,
    label,
    dimension,
    kind: "step",
    value,
    hidden: Math.min(cursor, cursor + value),
    amount: Math.abs(value),
  };
}

/** First selected scenario, then each dimension of the gap, then the second selected scenario. Steps sum to the gap. */
export function buildCaseBridge(
  points: ComparisonPoint[],
  fromId: string,
  fromName: string,
  toId: string,
  toName: string,
): BridgeBar[] {
  let start = 0;
  let end = 0;
  for (const point of points) {
    const fromValue = point.cases[fromId];
    const toValue = point.cases[toId];
    if (fromValue == null || toValue == null) continue;
    start += fromValue;
    end += toValue;
  }
  const delta = end - start;
  const shares = CASE_BRIDGE_SHARE[toId] ?? { share: 1 };
  const steps = BRIDGE_STEPS.map((step) => ({ ...step, value: delta * (shares[step.id] ?? 0) }));
  const drift = delta - steps.reduce((sum, step) => sum + step.value, 0);
  const host = steps.reduce((best, step) => (Math.abs(step.value) > Math.abs(best.value) ? step : best));
  if (host) host.value += drift;

  const bars: BridgeBar[] = [bridgeAnchor(`from-${fromId}`, fromName, start, "start")];
  let cursor = start;
  for (const step of steps) {
    bars.push(bridgeStep(step.id, step.label, step.dimension, cursor, step.value));
    cursor += step.value;
  }
  bars.push(bridgeAnchor(`to-${toId}`, toName, end, "end"));
  return bars;
}

export function summarizeGap(points: ComparisonPoint[]) {
  let base = 0;
  let current = 0;
  let published = 0;
  let counted = 0;
  for (const point of points) {
    if (point.base == null || point.current == null) continue;
    base += point.base;
    current += point.current;
    published += point.published ?? point.base;
    counted += 1;
  }
  const delta = current - base;
  return {
    delta,
    pct: base === 0 ? 0 : delta / base,
    publishedPct: base === 0 ? 0 : (published - base) / base,
    counted,
  };
}

export function axisMax(values: number[], axis: "k" | "m") {
  const peak = values.reduce((max, value) => Math.max(max, value), 0);
  const step = axis === "k" ? 5000 : 5_000_000;
  return Math.max(step, Math.ceil(peak / step) * step);
}

function axisTickStep(max: number, axis: "k" | "m") {
  const unit = axis === "k" ? 1000 : 1_000_000;
  const rough = Math.max(max / unit / 6, 0.5);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const normalized = rough / magnitude;
  const nice = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10;
  return nice * magnitude * unit;
}

export function axisTicks(max: number, axis: "k" | "m") {
  const step = axisTickStep(max, axis);
  const count = Math.round(max / step);
  return Array.from({ length: count + 1 }, (_, index) => index * step);
}

export function formatAxisTick(value: number, axis: "k" | "m") {
  if (value === 0) return "0";
  const scaled = axis === "k" ? value / 1000 : value / 1_000_000;
  const suffix = axis === "k" ? "k" : "M";
  const rounded = Math.round(Math.abs(scaled) * 10) / 10;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  return `${scaled < 0 ? "−" : ""}${text}${suffix}`;
}

export function formatPointValue(value: number | null, axis: "k" | "m") {
  if (value == null || Number.isNaN(value)) return "—";
  if (axis === "k") {
    return value.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  }
  const millions = value / 1_000_000;
  return `${millions.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}M`;
}

export function formatSigned(value: number, axis: "k" | "m") {
  if (value === 0) return formatPointValue(0, axis);
  const sign = value > 0 ? "+" : "−";
  return `${sign}${formatPointValue(Math.abs(value), axis)}`;
}

export function formatPercent(value: number) {
  if (!Number.isFinite(value)) return "—";
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${(Math.abs(value) * 100).toFixed(1)}%`;
}

export function comparisonToCsv(
  panels: { name: string; kpi: string; country: string; slice: string; grain: string; points: ComparisonPoint[] }[],
) {
  const header = [
    "Panel",
    "KPI",
    "Country",
    "Slice",
    "Grain",
    "Period",
    "Base case",
    "Scenario 1",
    "Difference",
    "Scenario 2",
    "Scenario 3",
    "Published",
    "Actual",
    "Compare",
  ];
  const rows = panels.flatMap((panel) =>
    panel.points.map((point) => [
      panel.name,
      panel.kpi,
      panel.country,
      panel.slice,
      panel.grain,
      point.label,
      point.base ?? "",
      point.current ?? "",
      point.base != null && point.current != null ? point.current - point.base : "",
      point.downside ?? "",
      point.upside ?? "",
      point.published ?? "",
      point.actual ?? "",
      point.compare ?? "",
    ]),
  );
  return [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
    .join("\n");
}

/** How strongly each input moves volume and sales. Demo weights for the tornado. */
const SENSITIVITY_WEIGHT: Record<string, { volume: number; sales: number }> = {
  "historical-volume": { volume: 0.85, sales: 0.8 },
  "custom-baseline": { volume: 0.7, sales: 0.65 },
  prevalence: { volume: 0.75, sales: 0.7 },
  dx: { volume: 0.5, sales: 0.45 },
  tx: { volume: 0.45, sales: 0.4 },
  eligibility: { volume: 0.4, sales: 0.38 },
  dosage: { volume: 0.3, sales: 0.28 },
  dot: { volume: 0.35, sales: 0.32 },
  compliance: { volume: 0.35, sales: 0.32 },
  algorithm: { volume: 0.28, sales: 0.25 },
  yoy: { volume: 0.55, sales: 0.5 },
  category: { volume: 0.08, sales: 0.08 },
  start: { volume: 0.12, sales: 0.12 },
  ttp: { volume: 0.18, sales: 0.16 },
  impact: { volume: 0.4, sales: 0.36 },
  retail: { volume: 0.22, sales: 0.2 },
  hospital: { volume: 0.22, sales: 0.2 },
  public: { volume: 0.08, sales: 0.1 },
  private: { volume: 0.08, sales: 0.1 },
  loe: { volume: 0.2, sales: 0.22 },
  "sandoz-launch": { volume: 0.18, sales: 0.18 },
  ooe: { volume: 0.1, sales: 0.1 },
  competition: { volume: 0.16, sales: 0.18 },
  penetration: { volume: 0.6, sales: 0.55 },
  share: { volume: 0.8, sales: 0.85 },
  originator: { volume: 0.05, sales: 0.55 },
  "list-discount": { volume: 0.02, sales: 0.45 },
  "net-discount": { volume: 0, sales: 0.4 },
};

export type SensitivityRow = {
  key: string;
  stepId: InputStepId;
  assumption: string;
  detail: string;
  year: number;
  unit: AssumptionUnit;
  base: number;
  baseLabel?: string;
  downside: number;
  upside: number;
  downsideLabel?: string;
  upsideLabel?: string;
  downsideImpact: number;
  upsideImpact: number;
};

function assumptionKey(row: AssumptionCompareRow) {
  const parts = row.id.split("-");
  return parts.slice(2).join("-");
}

function relativeMove(base: number, next: number, unit: AssumptionUnit) {
  if (unit === "text") return 0;
  if (base === 0) return next / 20;
  return (next - base) / Math.abs(base);
}

export function sensitivityCountries() {
  const names = new Set(ASSUMPTION_ROWS.map((row) => row.country));
  return COUNTRIES.filter((country) => names.has(country.name));
}

/** Tornado inputs for one country. Impacts scale with the selected selling unit, channel, and KPI. */
export function buildSensitivity({
  countryId,
  sliceId,
  channelId,
  kpi,
}: {
  countryId: string;
  sliceId: string;
  channelId: string;
  kpi: KpiId;
}): { baseValue: number; rows: SensitivityRow[] } {
  const country = COUNTRIES.find((item) => item.id === countryId);
  const points = buildComparisonSeries({
    kpi,
    countryId,
    sliceId,
    channelId,
    grain: "year",
    mode: "ini",
    startYear: 2026,
    endYear: 2031,
  });
  const baseValue = points.reduce((sum, point) => sum + (point.base ?? 0), 0);
  const salesKpi = kpi === "net-sales" || kpi === "gross";
  const scoped = ASSUMPTION_ROWS.filter((row) => row.country === country?.name);
  const names = [...new Set(scoped.map((row) => row.assumption))];

  const rows = names.map((name) => {
    const group = scoped.filter((row) => row.assumption === name);
    const picked = group.reduce((best, row) => {
      const score = (item: AssumptionCompareRow) => {
        const downsideDelta = Math.abs((item.cases.downside ?? item.base) - item.base);
        const upsideDelta = Math.abs((item.cases.upside ?? item.base) - item.base);
        const text = (item.caseLabels?.downside && item.caseLabels.downside !== item.baseLabel ? 1 : 0) + (item.caseLabels?.upside && item.caseLabels.upside !== item.baseLabel ? 1 : 0);
        return downsideDelta + upsideDelta + text;
      };
      return score(row) > score(best) ? row : best;
    });
    const key = assumptionKey(picked);
    let weight = (SENSITIVITY_WEIGHT[key] ?? { volume: 0.1, sales: 0.1 })[salesKpi ? "sales" : "volume"];
    if (channelId === "retail" && key === "hospital") weight *= 0.4;
    if (channelId === "hospital" && key === "retail") weight *= 0.4;
    if (channelId === "retail" && key === "retail") weight *= 1.35;
    if (channelId === "hospital" && key === "hospital") weight *= 1.35;
    const downsideLabel = picked.caseLabels?.downside;
    const upsideLabel = picked.caseLabels?.upside;
    const downsideRelative = picked.unit === "text" ? (downsideLabel && downsideLabel !== picked.baseLabel ? -0.12 : 0) : relativeMove(picked.base, picked.cases.downside ?? picked.base, picked.unit);
    const upsideRelative = picked.unit === "text" ? (upsideLabel && upsideLabel !== picked.baseLabel ? 0.12 : 0) : relativeMove(picked.base, picked.cases.upside ?? picked.base, picked.unit);
    return {
      key,
      stepId: picked.stepId,
      assumption: picked.assumption,
      detail: picked.detail,
      year: picked.year,
      unit: picked.unit,
      base: picked.base,
      baseLabel: picked.baseLabel,
      downside: picked.cases.downside ?? picked.base,
      upside: picked.cases.upside ?? picked.base,
      downsideLabel,
      upsideLabel,
      downsideImpact: baseValue * weight * downsideRelative,
      upsideImpact: baseValue * weight * upsideRelative,
    };
  });

  return { baseValue, rows };
}

/** Illustrative L+10 net sales, USD m, with every driver at Base. Each driver's downside and upside result sits either side of it. */
export const SENSITIVITY_BASE_SALES = 254;

/** Illustrative L+10 net sales, USD m, when one driver sits at its downside or upside and every other driver is at Base. */
export const SENSITIVITY_DRIVERS = [
  { assumption: "Sandoz share", downside: "22%", base: "24.5%", upside: "27%", downsideSales: 228.3, upsideSales: 280.2 },
  { assumption: "Market growth", downside: "3%", base: "4%", upside: "5%", downsideSales: 240.5, upsideSales: 268.8 },
  { assumption: "Launch timing", downside: "+6 months", base: "On time", upside: "−3 months", downsideSales: 242.4, upsideSales: 260.1 },
  { assumption: "Price discount", downside: "10%", base: "8%", upside: "6%", downsideSales: 248.7, upsideSales: 259.8 },
] as const;

export type TornadoBar = {
  assumption: string;
  downside: string;
  base: string;
  upside: string;
  downsideSales: number;
  upsideSales: number;
  /** Net sales at Base for the chosen country and year, USD m. */
  baseSales: number;
  /** Change from Base when the driver is at its downside / upside, in USD. The zero line is the Base result. */
  downsideImpact: number;
  upsideImpact: number;
};

export const PEAK_YEAR = 2030;

export function sensitivityTornado(countryId: string, year: number): TornadoBar[] {
  const country = COUNTRIES.find((item) => item.id === countryId);
  const unitedStates = COUNTRIES.find((item) => item.id === "us");
  const countryScale = country && unitedStates ? country.factor / unitedStates.factor : 1;
  const yearScale = Math.max(0.45, 1 - Math.abs(year - PEAK_YEAR) * 0.08);
  const scale = countryScale * yearScale;
  const baseSales = Math.round(SENSITIVITY_BASE_SALES * scale * 10) / 10;
  return SENSITIVITY_DRIVERS.map((driver) => {
    const downsideSales = Math.round(driver.downsideSales * scale * 10) / 10;
    const upsideSales = Math.round(driver.upsideSales * scale * 10) / 10;
    return {
      ...driver,
      downsideSales,
      upsideSales,
      baseSales,
      downsideImpact: (downsideSales - baseSales) * 1_000_000,
      upsideImpact: (upsideSales - baseSales) * 1_000_000,
    };
  }).sort((left, right) => (right.upsideSales - right.downsideSales) - (left.upsideSales - left.downsideSales));
}
