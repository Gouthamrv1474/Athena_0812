/** The forecast flow: a 5-step Setup phase, then a 5-step Workspace phase. Slugs are route segments. */
export type ForecastStep = { slug: string; label: string; phase: "setup" | "workspace" };

export const SETUP_STEPS: ForecastStep[] = [
  { slug: "scope", label: "Scope Configuration", phase: "setup" },
  { slug: "launch-lifecycle", label: "Launch & Lifecycle Configuration", phase: "setup" },
  { slug: "sku-pack", label: "Volume and SKU Details", phase: "setup" },
  { slug: "market-channel", label: "Market & Channel Segmentation", phase: "setup" },
  { slug: "assign-co-owners", label: "Assign Co-owners & Send", phase: "setup" },
];

export const WORKSPACE_STEPS: ForecastStep[] = [
  { slug: "market-estimation", label: "Market Estimation", phase: "workspace" },
  { slug: "market-events", label: "Market Events", phase: "workspace" },
  { slug: "market-segmentation", label: "Market Segmentation", phase: "workspace" },
  { slug: "launch-details", label: "Launch Details", phase: "workspace" },
  { slug: "demand-revenue", label: "Demand & Revenue Estimation", phase: "workspace" },
];

export const FORECAST_STEPS = [...SETUP_STEPS, ...WORKSPACE_STEPS];

export const stepHref = (id: string, slug: string) => `/forecast/${id}/${slug}`;
export const nextStep = (slug: string) => FORECAST_STEPS[FORECAST_STEPS.findIndex((s) => s.slug === slug) + 1];
