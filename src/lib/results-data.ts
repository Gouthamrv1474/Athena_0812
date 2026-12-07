import { COGS_MARGIN, DEFAULT_CHANNELS, EPI_FUNNEL, MARKET_EVENTS, OUTPUTS, SCENARIOS, type Scenario } from "./forecast-data.ts";
import type { StepSlug } from "./steps.ts";

/**
 * Results for every Input step, keyed by the step slug. `StepSlug` comes from steps.ts, so adding an Input step
 * fails the type check here until its results are described.
 *
 * ponytail: the numbers are derived from the static OUTPUTS series, not a model. Replace getResults() with the
 * real calculator; the screens only read this shape.
 */
export type ResultRow = { label: string; unit: string; values: number[]; /** A rate: not split between SKUs. */ ratio?: boolean };
export type ResultFact = { label: string; value: string };
export type ResultSection =
  | { kind: "series"; title: string; /** Follows the SKU Split chosen on Input. */ perSku?: boolean; rows: ResultRow[] }
  | { kind: "facts"; title: string; facts: ResultFact[] };
export type StepResults = { title: string; note: string; sections: ResultSection[] };
export type Results = { years: string[]; steps: Record<StepSlug, StepResults> };

/** Share of each SKU in the Sandoz volume (SKU 1..4); adds to 1. */
export const SKU_WEIGHTS = [0.4, 0.3, 0.2, 0.1];

const r1 = (n: number) => Math.round(n * 10) / 10;

/** `factor(rowName, year)` is how far the user's Input edits moved a row from its loaded value (1 = untouched). */
export function getResults(scenario: Scenario = "base", factor: (name: string, year: string) => number = () => 1): Results {
  // Edited inputs flow through: epidemiology rates scale patients and market volume, Sandoz Share scales share, volume and sales.
  const epi = (y: string) => ["epi-dx-rate", "epi-tx-rate", "epi-eligibility", "epi-compliance"].reduce((t, n) => t * factor(n, y), 1);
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
          { label: `Net sales, ${years[years.length - 1]}`, value: `USD ${o[o.length - 1].netSales} m` },
        ] }],
      },
      "launch-lifecycle": {
        title: "Launch & Lifecycle Configuration",
        note: "Where the launch and lifecycle assumptions land.",
        sections: [{ kind: "facts", title: "Launch outcomes", facts: [
          { label: "First year of sales", value: years[0] },
          { label: "Peak Sandoz share", value: `${peak.share} % in ${peak.year}` },
          { label: "Peak net sales", value: `USD ${Math.max(...o.map((x) => x.netSales))} m` },
        ] }],
      },
      "sku-pack": {
        title: "Volume and SKU Details",
        note: "Sandoz volume by pack, split with the same SKU weights as the Input step.",
        sections: [{ kind: "series", title: "Sandoz volume", perSku: true, rows: [series("Volume", "k units", (x) => x.volume)] }],
      },
      "market-channel": {
        title: "Market & Channel Segmentation",
        note: "Market volume by channel.",
        sections: [{ kind: "series", title: "Market volume by channel", rows: DEFAULT_CHANNELS.map((c) => series(c.name, "k units", (x) => (marketVol(x) * c.share) / 100)) }],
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
      "market-segmentation": {
        title: "Market Segmentation",
        note: "Sandoz volume by segment.",
        sections: [{ kind: "series", title: "Sandoz volume by segment", perSku: true, rows: DEFAULT_CHANNELS.map((c) => series(c.name, "k units", (x) => (x.volume * c.share) / 100)) }],
      },
      "launch-details": {
        title: "Launch Details",
        note: "Uptake after the Sandoz launch date.",
        sections: [{ kind: "series", title: "Uptake", perSku: true, rows: [
          series("Sandoz share", "%", (x) => x.share, true),
          series("Share of peak", "%", (x) => (x.share / peak.share) * 100, true),
        ] }],
      },
      "demand-revenue": {
        title: "Demand & Revenue Estimation",
        note: "Demand, then revenue after gross-to-net.",
        sections: [
          { kind: "series", title: "Demand Estimation", perSku: true, rows: [series("Sandoz share", "%", (x) => x.share, true), series("Sandoz volume", "k units", (x) => x.volume)] },
          { kind: "series", title: "Revenue Estimation", perSku: true, rows: [
            series("Gross sales", "USD m", (x) => x.gross),
            series("Net sales", "USD m", (x) => x.netSales),
            series("Gross-to-net", "%", (x) => (1 - x.netSales / x.gross) * 100, true),
            series("Gross margin", "USD m", (x) => x.netSales - (cogs * x.volume) / 1000),
          ] },
        ],
      },
    },
  };
}

/** Rows for one SKU: amounts follow the SKU's weight, rates stay as they are. */
export const skuRows = (rows: ResultRow[], weight: number): ResultRow[] =>
  rows.map((r) => (r.ratio ? r : { ...r, values: r.values.map((v) => r1(v * weight)) }));
