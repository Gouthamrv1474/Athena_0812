/**
 * Series for the Scenario Comparison screen.
 *
 * This app has no database and no assumption tables. Forecast inputs,
 * assumptions, and outputs live as static TypeScript (forecast-data.ts and
 * the persona dashboards). These curves are illustrative shapes so the
 * comparison UI can filter by KPI, country, presentation, SKU, and year.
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
  { id: "all", name: "Select All", factor: 1 },
  { id: "10mg", name: "10 mg Oral", factor: 0.34 },
  { id: "25mg", name: "25 mg Vial", factor: 0.28 },
  { id: "50mg", name: "50 mg Prefilled", factor: 0.23 },
  { id: "100mg", name: "100 mg Infusion", factor: 0.15 },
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

export type InputStepId = "market" | "demand" | "price";
export type AssumptionUnit = "percent" | "number" | "months";

/** Same families as the forecast input screens. */
export const INPUT_FLOW: { id: InputStepId; label: string; detail: string }[] = [
  { id: "market", label: "Market Estimation", detail: "DX rate, TX rate, eligibility, dosage, DOT, and compliance" },
  { id: "demand", label: "Demand Estimation", detail: "GX/Bio penetration and Sandoz share" },
  { id: "price", label: "Price Inputs", detail: "Cost Plus Approach" },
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
  unit: AssumptionUnit;
  cases: Record<string, number>;
};

export const ASSUMPTION_YEARS = [2026, 2027, 2028];

function scenarioValues(base: number, updates: Partial<Record<"low" | "high" | "base-v31" | "base-v32" | "early-access", number>>) {
  return {
    low: updates.low ?? base,
    high: updates.high ?? base,
    "base-v31": updates["base-v31"] ?? base,
    "base-v32": updates["base-v32"] ?? base,
    "early-access": updates["early-access"] ?? base,
  };
}

function inputRow(
  id: string,
  stepId: InputStepId,
  assumption: string,
  detail: string,
  country: string,
  year: number,
  where: string,
  base: number,
  unit: AssumptionUnit,
  updates: Partial<Record<"low" | "high" | "base-v31" | "base-v32" | "early-access", number>>,
): AssumptionCompareRow {
  return {
    id,
    stepId,
    assumption,
    detail,
    country,
    year,
    period: String(year),
    where,
    base,
    unit,
    cases: scenarioValues(base, updates),
  };
}

/** Only the scenarios named in `updates` differ from Base case. The list shows those rows. */
export const ASSUMPTION_ROWS: AssumptionCompareRow[] = [
  inputRow("us-2026-dx", "market", "DX Rate", "Market Estimation", "United States", 2026, "2026", 48, "percent", { high: 55 }),
  inputRow("us-2026-tx", "market", "TX Rate", "Market Estimation", "United States", 2026, "2026", 72, "percent", { high: 78 }),
  inputRow("us-2026-eligibility", "market", "Eligibility %", "Market Estimation", "United States", 2026, "2026", 80, "percent", { high: 86 }),
  inputRow("us-2026-compliance", "market", "Compliance (%)", "Market Estimation", "United States", 2026, "2026", 85, "percent", { low: 78 }),
  inputRow("us-2026-dot", "market", "DOT (# of days)", "Market Estimation", "United States", 2026, "2026", 28, "number", { low: 21 }),
  inputRow("us-2026-dosage", "market", "Dosage (In Mg)", "Market Estimation", "United States", 2026, "2026", 45, "number", { "base-v31": 48 }),
  inputRow("us-2026-pen-oral", "demand", "SKU 1 - 10mg Oral · GX/Bio Penetration", "Demand", "United States", 2026, "SKU 1 - 10mg Oral", 36, "percent", { high: 44, low: 30 }),
  inputRow("us-2026-share-oral", "demand", "SKU 1 - 10mg Oral · Sandoz Share", "Demand", "United States", 2026, "SKU 1 - 10mg Oral", 24, "percent", { high: 31 }),
  inputRow("us-2026-pen-vial", "demand", "SKU 2 - 25mg Vial · GX/Bio Penetration", "Demand", "United States", 2026, "SKU 2 - 25mg Vial", 31, "percent", { high: 39, "early-access": 40 }),
  inputRow("us-2026-share-vial", "demand", "SKU 2 - 25mg Vial · Sandoz Share", "Demand", "United States", 2026, "SKU 2 - 25mg Vial", 19, "percent", { low: 14 }),
  inputRow("us-2026-tpc-oral", "price", "SKU 1 - 10mg Oral · Sandoz TPC", "Cost Plus", "United States", 2026, "SKU 1 - 10mg Oral", 100, "number", { high: 108, "base-v32": 96 }),
  inputRow("us-2026-gm-oral", "price", "SKU 1 - 10mg Oral · GM Target (%)", "Cost Plus", "United States", 2026, "SKU 1 - 10mg Oral", 62, "percent", { high: 68, low: 56 }),
  inputRow("us-2026-tpc-vial", "price", "SKU 2 - 25mg Vial · Sandoz TPC", "Cost Plus", "United States", 2026, "SKU 2 - 25mg Vial", 100, "number", { high: 106, low: 92 }),
  inputRow("us-2027-dx", "market", "DX Rate", "Market Estimation", "United States", 2027, "2027", 50, "percent", { high: 57 }),
  inputRow("us-2027-share-oral", "demand", "SKU 1 - 10mg Oral · Sandoz Share", "Demand", "United States", 2027, "SKU 1 - 10mg Oral", 26, "percent", { high: 32 }),
  inputRow("us-2027-pen-prefilled", "demand", "SKU 3 - 50mg Prefilled · GX/Bio Penetration", "Demand", "United States", 2027, "SKU 3 - 50mg Prefilled", 27, "percent", { high: 34 }),
  inputRow("us-2027-tpc-vial", "price", "SKU 2 - 25mg Vial · Sandoz TPC", "Cost Plus", "United States", 2027, "SKU 2 - 25mg Vial", 100, "number", { low: 90 }),
  inputRow("us-2027-gm-oral", "price", "SKU 1 - 10mg Oral · GM Target (%)", "Cost Plus", "United States", 2027, "SKU 1 - 10mg Oral", 62, "percent", { low: 56, "early-access": 66 }),
  inputRow("us-2028-eligibility", "market", "Eligibility %", "Market Estimation", "United States", 2028, "2028", 82, "percent", { high: 88 }),
  inputRow("us-2028-pen-infusion", "demand", "SKU 4 - 100mg Infusion · GX/Bio Penetration", "Demand", "United States", 2028, "SKU 4 - 100mg Infusion", 18, "percent", { high: 25 }),
  inputRow("us-2028-compliance", "market", "Compliance (%)", "Market Estimation", "United States", 2028, "2028", 86, "percent", { low: 80 }),
  inputRow("de-2026-dx", "market", "DX Rate", "Market Estimation", "Germany", 2026, "2026", 44, "percent", { high: 50 }),
  inputRow("de-2026-share-oral", "demand", "SKU 1 - 10mg Oral · Sandoz Share", "Demand", "Germany", 2026, "SKU 1 - 10mg Oral", 20, "percent", { high: 26, low: 15 }),
  inputRow("de-2027-gm-oral", "price", "SKU 1 - 10mg Oral · GM Target (%)", "Cost Plus", "Germany", 2027, "SKU 1 - 10mg Oral", 58, "percent", { low: 52 }),
  inputRow("jp-2026-compliance", "market", "Compliance (%)", "Market Estimation", "Japan", 2026, "2026", 88, "percent", { high: 92 }),
  inputRow("jp-2026-tpc-oral", "price", "SKU 1 - 10mg Oral · Sandoz TPC", "Cost Plus", "Japan", 2026, "SKU 1 - 10mg Oral", 100, "number", { low: 91 }),
  inputRow("jp-2028-pen-oral", "demand", "SKU 1 - 10mg Oral · GX/Bio Penetration", "Demand", "Japan", 2028, "SKU 1 - 10mg Oral", 29, "percent", { "early-access": 35 }),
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
    href: "/forecast/sdz-ustekinumab/market",
  },
  {
    group: "Demand & Price",
    where: "Canada Sandoz share, 2034",
    from: "18%",
    to: "24%",
    href: "/forecast/sdz-ustekinumab/penetration",
  },
  {
    group: "Demand & Price",
    where: "Japan Sandoz TPC, 10 mg Oral, 2037",
    from: "100",
    to: "91",
    href: "/forecast/sdz-ustekinumab/pricing",
  },
];

export function kpiOption(id: KpiId) {
  return KPI_OPTIONS.find((kpi) => kpi.id === id) ?? KPI_OPTIONS[0];
}

export function chartTitle(id: KpiId, grain: Grain) {
  const period = grain === "year" ? "Yearly" : "Monthly";
  return `${kpiOption(id).label} (${period})`;
}

function sliceFactor(sliceId: string) {
  return (
    LEQ_FORMS.find((item) => item.id === sliceId)?.factor ??
    SKUS.find((item) => item.id === sliceId)?.factor ??
    1
  );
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

export const FORECAST_CASES = [
  { id: "low", name: "Low case", color: "#E06A3A" },
  { id: "high", name: "High case", color: "#007080" },
  { id: "base-v31", name: "Base case v3.1", color: "#2060A0" },
  { id: "base-v32", name: "Base case v3.2", color: "#844830" },
  { id: "early-access", name: "High case: Early Access", color: "#004090" },
] as const;

function caseShape(year: number, id: string) {
  const span = (start: number) => (year >= start ? Math.min(1, (year - start) / (FY_MAX - start)) : 0);
  const progress = span(2027);
  const early = span(2025);
  if (id === "low") return year >= 2027 ? 1 - 0.14 * progress : 0.985;
  if (id === "high") return year >= 2027 ? 1 + 0.16 * progress : 1.01;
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
  grain: Grain;
  mode: SeriesMode;
  startYear: number;
  endYear: number;
  draftScale?: number;
}): ComparisonPoint[] {
  const factor = countryFactor(countryId) * sliceFactor(sliceId);
  const compareFactor =
    compareCountryId && compareCountryId !== countryId
      ? countryFactor(compareCountryId) * sliceFactor(sliceId)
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
  { id: "share", label: "Sandoz share", dimension: "Numerical assumption" },
  { id: "price", label: "Price", dimension: "Numerical assumption" },
  { id: "event-impact", label: "Event impact", dimension: "Numerical assumption" },
  { id: "launch", label: "Launch date", dimension: "Timings" },
  { id: "competitor", label: "Competitor launch", dimension: "Timings" },
  { id: "event-timing", label: "Event timing", dimension: "Timings" },
  { id: "uptake", label: "Uptake speed", dimension: "Shape of curve" },
  { id: "event-curve", label: "Event curve", dimension: "Shape of curve" },
];

/** Share of the gap explained by each dimension. Missing steps stay at zero. */
const CASE_BRIDGE_SHARE: Record<string, Record<string, number>> = {
  low: { share: 0.4, price: 0.18, "event-impact": 0.12, competitor: 0.12, uptake: 0.18 },
  high: { share: 0.34, price: 0.12, "event-impact": 0.24, "event-timing": 0.08, uptake: 0.22 },
  "base-v31": { share: 0.65, price: 0.35 },
  "base-v32": { share: 0.4, price: 0.15, uptake: 0.3, "event-curve": 0.15 },
  "early-access": { launch: 0.46, competitor: 0.12, "event-timing": 0.1, uptake: 0.2, "event-curve": 0.12 },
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

/** Base case total, then each scenario dimension, then the selected case total. Steps sum to the gap. */
export function buildCaseBridge(points: ComparisonPoint[], caseId: string, caseName: string): BridgeBar[] {
  let base = 0;
  let end = 0;
  for (const point of points) {
    const scenarioValue = point.cases[caseId];
    if (point.base == null || scenarioValue == null) continue;
    base += point.base;
    end += scenarioValue;
  }
  const delta = end - base;
  const shares = CASE_BRIDGE_SHARE[caseId] ?? { share: 1 };
  const steps = BRIDGE_STEPS.map((step) => ({ ...step, value: delta * (shares[step.id] ?? 0) }));
  const drift = delta - steps.reduce((sum, step) => sum + step.value, 0);
  const host = steps.reduce((best, step) => (Math.abs(step.value) > Math.abs(best.value) ? step : best));
  if (host) host.value += drift;

  const bars: BridgeBar[] = [bridgeAnchor("base", "Base case", base, "start")];
  let cursor = base;
  for (const step of steps) {
    bars.push(bridgeStep(step.id, step.label, step.dimension, cursor, step.value));
    cursor += step.value;
  }
  bars.push(bridgeAnchor(caseId, caseName, end, "end"));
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
