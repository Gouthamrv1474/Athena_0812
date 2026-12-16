import { COGS_MARGIN, DEFAULT_CHANNELS, EPI_FUNNEL, MARKET_EVENTS, OUTPUTS, SCENARIOS, type Scenario } from "./forecast-data.ts";
import type { StepSlug } from "./steps.ts";
import { DEFAULT_SPLIT, splitWeights } from "./selling-units.ts";

/**
 * Results for every Input step, keyed by the step slug. `StepSlug` comes from steps.ts, so adding an Input step
 * fails the type check here until its results are described.
 *
 * ponytail: the numbers are derived from the static OUTPUTS series, not a model. Replace getResults() with the
 * real calculator; the screens only read this shape.
 */
export type ResultRow = { label: string; unit: string; values: number[]; /** A rate: not split between selling units. */ ratio?: boolean };
export type ResultFact = { label: string; value: string };
export type ResultSection =
  | { kind: "series"; title: string; /** Follows the selling unit split chosen on Input. */ perSku?: boolean; rows: ResultRow[] }
  | { kind: "facts"; title: string; facts: ResultFact[] };
export type StepResults = { title: string; note: string; sections: ResultSection[] };
export type Results = { years: string[]; steps: Record<Exclude<StepSlug, "assign-co-owners">, StepResults> };

/** Default share of each selling unit in the Sandoz volume; adds to 1. The Input step's split % replaces it via skuRows(rows, weight). */
export const SKU_WEIGHTS = splitWeights(DEFAULT_SPLIT);

const r1 = (n: number) => Math.round(n * 10) / 10;

/** `factor(rowName, year)` is how far the user's Input edits moved a row from its loaded value (1 = untouched). */
export function getResults(scenario: Scenario = "base", factor: (name: string, year: string) => number = () => 1, cur = "USD"): Results {
  // Edited inputs flow through: epidemiology rates scale patients and market volume, Sandoz Share scales share, volume and sales.
  const epi = (y: string) => ["epi-population", "epi-diagnosis-rate-dx", "epi-treatment-rate-tx", "epi-filter-*", "epi-treatment-category-class-share", "epi-product-share", "epi-compliance"].reduce((t, n) => t * factor(n, y), 1);
  const o = OUTPUTS[scenario].map((x) => {
    const f = factor("dem-all-sandoz-share", x.year);
    return { ...x, share: x.share * f, volume: x.volume * f, netSales: x.netSales * f, gross: x.gross * f };
  });
  const years = o.map((x) => x.year);
  const series = (label: string, unit: string, f: (x: (typeof o)[number], i: number) => number, ratio?: boolean): ResultRow => ({ label, unit, ratio, values: o.map((x, i) => r1(f(x, i))) });
  // Smooth market growth from the first-year implied market (shares in OUTPUTS are whole numbers, so deriving each year from them is jumpy).
  const base = OUTPUTS[scenario][0].volume / (OUTPUTS[scenario][0].share / 100);
  const marketVol = (x: (typeof o)[number]) => base * 1.01 ** o.indexOf(x) * epi(x.year);
  const cogs = COGS_MARGIN.find((c) => c.id === "cogs")?.value ?? 0;
  const peak = o.reduce((a, b) => (b.share > a.share ? b : a));
  const scenarioName = SCENARIOS.find((s) => s.id === scenario)?.name ?? scenario;
  const sandozPatients = series("Sandoz patients", "k", (x, i) => (EPI_FUNNEL[EPI_FUNNEL.length - 1].value * 1000 * 1.01 ** i * epi(x.year) * x.share) / 100);

  return {
    years,
    steps: {
      scope: {
        title: "Scope Configuration",
        note: "Headline results for the scope configured on the Scope step.",
        sections: [{ kind: "facts", title: "Results at a glance", facts: [
          { label: "Scenario", value: scenarioName },
          { label: "Forecast horizon", value: `${years[0]} to ${years[years.length - 1]}` },
          { label: "Sandoz volume, total", value: `${o.reduce((t, x) => t + x.volume, 0).toLocaleString("en-US")} k units` },
          { label: `Sandoz net sales, ${years[years.length - 1]}`, value: `${cur} ${o[o.length - 1].netSales} m` },
        ] }],
      },
      "volume-sku-segmentation": {
        title: "Market Segmentation and Selling unit details",
        note: "Sandoz volume by pack (same selling unit weights as the Input step) and market volume by channel.",
        sections: [
          { kind: "series", title: "Sandoz volume", perSku: true, rows: [series("Volume", "k units", (x) => x.volume)] },
          { kind: "series", title: "Market volume by channel", rows: DEFAULT_CHANNELS.map((c) => series(c.name, "k units", (x) => (marketVol(x) * c.share) / 100)) },
        ],
      },
      "market-estimation": {
        title: "Market Estimation",
        note: "Patient flow from population to Sandoz patients, then market and Sandoz volume.",
        sections: [
          { kind: "series", title: "Patient flow", rows: [
            ...EPI_FUNNEL.map((f, n) => series(f.label, "k", (x, i) => f.value * 1000 * 1.01 ** i * (n === EPI_FUNNEL.length - 1 ? epi(x.year) : 1))),
            sandozPatients,
          ] },
          { kind: "series", title: "Volume", rows: [series("Market volume", "k units", marketVol), series("Sandoz volume", "k units", (x) => x.volume)] },
        ],
      },
      "market-events": {
        title: "Market Events",
        note: "Effect of each event on market volume, from its start year.",
        sections: [{ kind: "series", title: "Event impact on market volume", rows: MARKET_EVENTS.map((e) => {
          const pct = Number(e.impact.replace("−", "-").replace("%", ""));
          return series(e.name, "k units", (x) => (x.year >= e.year ? (marketVol(x) * pct) / 100 : 0));
        }) }],
      },
      "launch-details": {
        title: "Launch Details",
        note: "Uptake after the Sandoz launch date.",
        sections: [{ kind: "series", title: "Uptake", perSku: true, rows: [
          series("Sandoz share", "%", (x) => x.share, true),
          series("Share of peak", "%", (x) => (x.share / peak.share) * 100, true),
        ] }],
      },
      demand: {
        title: "Demand Estimation",
        note: "Sandoz share and volume, with volume split by market segment.",
        sections: [
          { kind: "series", title: "Demand Estimation", perSku: true, rows: [series("Sandoz share", "%", (x) => x.share, true), series("Sandoz volume", "k units", (x) => x.volume)] },
          { kind: "series", title: "Sandoz volume by segment", perSku: true, rows: DEFAULT_CHANNELS.map((c) => series(c.name, "k units", (x) => (x.volume * c.share) / 100)) },
        ],
      },
      revenue: {
        title: "Revenue Estimation",
        note: "Revenue after gross-to-net.",
        sections: [
          { kind: "series", title: "Revenue Estimation", perSku: true, rows: [
            series("Sandoz gross sales", `${cur} m`, (x) => x.gross),
            series("Sandoz net sales", `${cur} m`, (x) => x.netSales),
            series("Gross-to-net", "%", (x) => (1 - x.netSales / x.gross) * 100, true),
            series("Gross margin", `${cur} m`, (x) => x.netSales - (cogs * x.volume) / 1000),
          ] },
        ],
      },
    },
  };
}

/** Rows for one selling unit: amounts follow the Selling units weight, rates stay as they are. */
export const skuRows = (rows: ResultRow[], weight: number): ResultRow[] =>
  rows.map((r) => (r.ratio ? r : { ...r, values: r.values.map((v) => r1(v * weight)) }));

/** Rows that are a level at a point in time (rates, patient counts), not an amount per year. */
const isLevel = (r: ResultRow) => r.ratio || r.unit === "k";

/**
 * Twelve values per year for one row. A level is interpolated between year mid-points; an amount is shaped the same
 * way, then rescaled so each year's months add back up to the yearly value.
 * ponytail: a smooth shape, not a model output. Replace with the calculator's monthly series when it exists.
 */
export function monthlyValues(r: ResultRow): number[] {
  const n = r.values.length;
  const level = isLevel(r);
  const at = (m: number) => {
    const t = (m + 0.5) / 12 - 0.5; // position in years, 0 = middle of the first year
    const i = Math.min(Math.max(Math.floor(t), 0), n - 2);
    const f = Math.min(Math.max(t - i, 0), 1);
    return n < 2 ? r.values[0] : r.values[i] + (r.values[i + 1] - r.values[i]) * f;
  };
  return r.values.flatMap((yearly, y) => {
    const shape = Array.from({ length: 12 }, (_, k) => at(y * 12 + k));
    if (level) return shape.map(r1);
    const sum = shape.reduce((a, b) => a + b, 0);
    return shape.map((v) => r1(sum ? (v / sum) * yearly : yearly / 12));
  });
}
