export type ForecastStep = {
  slug: string;
  label: string;
  short: string;
  description: string;
};

/** The forecast creation flow, in order. Outputs is the last step. */
export const FORECAST_STEPS: ForecastStep[] = [
  {
    slug: "configuration",
    label: "Configuration",
    short: "Scope & mapping",
    description: "Product, therapy area, scenario, horizon and geography mapping",
  },
  {
    slug: "market",
    label: "Market Estimation",
    short: "Baseline & channels",
    description: "Epidemiology and historical baseline, market events, channel split",
  },
  {
    slug: "penetration",
    label: "Penetration",
    short: "Sandoz uptake",
    description: "Launch timing and biosimilar / generic penetration curve",
  },
  {
    slug: "pricing",
    label: "Pricing & GTN",
    short: "Gross-to-net",
    description: "Originator price, discount, rebates, COGS and margin",
  },
  {
    slug: "outputs",
    label: "Outputs",
    short: "Forecast & insights",
    description: "Volume, net sales, scenarios, simulator and key insights",
  },
];

export function stepIndex(slug: string) {
  return FORECAST_STEPS.findIndex((s) => s.slug === slug);
}
