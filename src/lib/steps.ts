/** The forecast flow: a 4-step Setup phase, then a 5-step Workspace phase. Slugs are route segments. */
export type ForecastStep = { slug: string; label: string; phase: "setup" | "workspace" };

export const SETUP_STEPS = [
  { slug: "scope", label: "Scope Configuration", phase: "setup" },
  { slug: "launch-lifecycle", label: "Launch & Lifecycle Configuration", phase: "setup" },
  { slug: "sku-pack", label: "Volume and SKU Details", phase: "setup" },
  { slug: "market-channel", label: "Market & Channel Segmentation", phase: "setup" },
] as const satisfies readonly ForecastStep[];

export const WORKSPACE_STEPS = [
  { slug: "market-estimation", label: "Market Estimation", phase: "workspace" },
  { slug: "market-events", label: "Market Events", phase: "workspace" },
  { slug: "market-segmentation", label: "Market Segmentation", phase: "workspace" },
  { slug: "launch-details", label: "Launch Details", phase: "workspace" },
  { slug: "demand-revenue", label: "Demand & Revenue Estimation", phase: "workspace" },
] as const satisfies readonly ForecastStep[];

export const FORECAST_STEPS = [...SETUP_STEPS, ...WORKSPACE_STEPS] as const;
/** Slug of every step; Results is typed against this so a new Input step cannot be left out. */
export type StepSlug = (typeof FORECAST_STEPS)[number]["slug"];

export const stepHref = (id: string, slug: string) => `/forecast/${id}/${slug}`;
export const resultHref = (id: string, slug: string) => `/forecast/${id}/results/${slug}`;
export const nextStep = (slug: string) => FORECAST_STEPS[FORECAST_STEPS.findIndex((s) => s.slug === slug) + 1];
