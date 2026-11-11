// Static demo data. Figures are illustrative only.

export const YEARS = [2026, 2027, 2028, 2029, 2030, 2031] as const;

export type ForecastStatus = "Draft" | "In review" | "Approved" | "Locked";

export type ForecastSummary = {
  id: string;
  product: string;
  molecule: string;
  therapyArea: string;
  indication: string;
  category: "Biosimilar" | "Generic" | "GLP" | "Anti-infective";
  geography: string;
  launch: string;
  status: ForecastStatus;
  /** slug of the step the forecast is currently on */
  currentStep: string;
  netSales2031: number; // USD m
  peakShare: number; // %
  owner: string;
  updated: string;
};

export const FORECASTS: ForecastSummary[] = [
  {
    id: "sdz-ustekinumab",
    product: "SDZ-Ustekinumab",
    molecule: "Ustekinumab",
    therapyArea: "Immunology",
    indication: "Plaque psoriasis",
    category: "Biosimilar",
    geography: "EU5 + Rest of Europe",
    launch: "Mar 2027",
    status: "In review",
    currentStep: "demand-revenue",
    netSales2031: 412,
    peakShare: 34,
    owner: "Nalina S.",
    updated: "2 hours ago",
  },
  {
    id: "sdz-denosumab",
    product: "SDZ-Denosumab",
    molecule: "Denosumab",
    therapyArea: "Bone health",
    indication: "Osteoporosis",
    category: "Biosimilar",
    geography: "EU5 + Canada",
    launch: "Jan 2026",
    status: "Approved",
    currentStep: "demand-revenue",
    netSales2031: 538,
    peakShare: 41,
    owner: "Shekhar R.",
    updated: "Yesterday",
  },
  {
    id: "sdz-edaravone",
    product: "SDZ-Edaravone",
    molecule: "Edaravone",
    therapyArea: "Rare disease",
    indication: "ALS",
    category: "Generic",
    geography: "Germany, UK, Belgium",
    launch: "Sep 2027",
    status: "Draft",
    currentStep: "launch-details",
    netSales2031: 96,
    peakShare: 27,
    owner: "Rishabh K.",
    updated: "3 days ago",
  },
  {
    id: "sdz-liraglutide",
    product: "SDZ-Liraglutide",
    molecule: "Liraglutide",
    therapyArea: "Metabolic",
    indication: "Type 2 diabetes",
    category: "GLP",
    geography: "EU5",
    launch: "Jun 2027",
    status: "Draft",
    currentStep: "market-segmentation",
    netSales2031: 284,
    peakShare: 22,
    owner: "Anjali M.",
    updated: "4 days ago",
  },
  {
    id: "sdz-aflibercept",
    product: "SDZ-Aflibercept",
    molecule: "Aflibercept",
    therapyArea: "Ophthalmology",
    indication: "nAMD",
    category: "Biosimilar",
    geography: "EU5 + Nordics",
    launch: "Nov 2026",
    status: "Locked",
    currentStep: "demand-revenue",
    netSales2031: 351,
    peakShare: 29,
    owner: "Jaskeerat S.",
    updated: "Last week",
  },
  {
    id: "sdz-daptomycin",
    product: "SDZ-Daptomycin",
    molecule: "Daptomycin",
    therapyArea: "Anti-infectives",
    indication: "cSSSI",
    category: "Anti-infective",
    geography: "Germany, Cluster 1",
    launch: "Apr 2028",
    status: "Draft",
    currentStep: "market-estimation",
    netSales2031: 58,
    peakShare: 18,
    owner: "Shivam P.",
    updated: "Last week",
  },
];

export function getForecast(id: string) {
  return FORECASTS.find((f) => f.id === id);
}

// ---------- Dashboard ----------

export const PORTFOLIO_NET_SALES = [
  { year: "2026", biosimilar: 312, generic: 148, glp: 0, anti: 22 },
  { year: "2027", biosimilar: 498, generic: 171, glp: 64, anti: 26 },
  { year: "2028", biosimilar: 702, generic: 190, glp: 138, anti: 31 },
  { year: "2029", biosimilar: 884, generic: 204, glp: 209, anti: 38 },
  { year: "2030", biosimilar: 1021, generic: 217, glp: 256, anti: 47 },
  { year: "2031", biosimilar: FORECASTS.filter((item) => item.category === "Biosimilar").reduce((total, item) => total + item.netSales2031, 0), generic: FORECASTS.filter((item) => item.category === "Generic").reduce((total, item) => total + item.netSales2031, 0), glp: FORECASTS.filter((item) => item.category === "GLP").reduce((total, item) => total + item.netSales2031, 0), anti: FORECASTS.filter((item) => item.category === "Anti-infective").reduce((total, item) => total + item.netSales2031, 0) },
];

export const PIPELINE_STAGES = [
  { label: "Forecast Setup", slug: "scope" },
  { label: "Market Estimation", slug: "market-estimation" },
  { label: "Market Events", slug: "market-events" },
  { label: "Market Segmentation", slug: "market-segmentation" },
  { label: "Launch Details", slug: "launch-details" },
  { label: "Demand & Revenue", slug: "demand-revenue" },
];

export const CYCLE = {
  name: "Q4 2026 Forecast Cycle",
  owner: "BD / PM / Launch Management",
  start: "1 October 2026",
  end: "20 November 2026",
  asOf: "6 November 2026",
  daysLeft: Math.round((Date.UTC(2026, 10, 20) - Date.UTC(2026, 10, 6)) / 86400000),
  pct: Math.round(((Date.UTC(2026, 10, 6) - Date.UTC(2026, 9, 1)) / (Date.UTC(2026, 10, 20) - Date.UTC(2026, 9, 1))) * 100),
  milestones: [
    { label: "Inputs frozen", date: "24 October 2026", done: true },
    { label: "Scenario review", date: "5 November 2026", done: true },
    { label: "Governance sign-off", date: "14 November 2026", done: false },
    { label: "Cycle lock", date: "20 November 2026", done: false },
  ],
};

export const ACTIVITY = [
  { who: "Nalina S.", what: "approved geography mapping for", target: "SDZ-Denosumab", when: "2h ago" },
  { who: "Shekhar R.", what: "submitted for review", target: "SDZ-Ustekinumab", when: "5h ago" },
  { who: "Rishabh K.", what: "updated GTN rebates on", target: "SDZ-Edaravone", when: "Yesterday" },
  { who: "Anjali M.", what: "switched curve to analogue on", target: "SDZ-Liraglutide", when: "2d ago" },
  { who: "Jaskeerat S.", what: "locked cycle inputs for", target: "SDZ-Aflibercept", when: "5d ago" },
];

// ---------- Forecast: SDZ-Ustekinumab ----------

export const GEOGRAPHY_MAPPING = [
  { country: "Germany", cluster: "Direct market", type: "Primary" },
  { country: "France", cluster: "Direct market", type: "Primary" },
  { country: "United Kingdom", cluster: "EUR", type: "Primary" },
  { country: "Italy", cluster: "Direct market", type: "Primary" },
  { country: "Spain", cluster: "Direct market", type: "Primary" },
  { country: "Belgium", cluster: "Cluster 1", type: "Primary" },
  { country: "Rest of Europe", cluster: "Scale-up of EU5", type: "Secondary" },
];

export const EPI_FUNNEL = [
  { label: "Total population (EU5 + BE)", value: 388.4, unit: "m", note: "Eurostat 2025" },
  { label: "Prevalence of plaque psoriasis", value: 6.2, unit: "m", note: "1.6% of population" },
  { label: "Moderate-to-severe", value: 1.24, unit: "m", note: "20% of prevalent" },
  { label: "Diagnosed & treated systemically", value: 0.62, unit: "m", note: "50% treated" },
  { label: "Biologic-eligible", value: 0.43, unit: "m", note: "70% eligible" },
];

/** Market volume in thousand standard units */
export const MARKET_VOLUME = [
  { year: "2023", historical: 4120, baseline: null, adjusted: null },
  { year: "2024", historical: 4380, baseline: null, adjusted: null },
  { year: "2025", historical: 4610, baseline: 4610, adjusted: 4610 },
  { year: "2026", historical: null, baseline: 4840, adjusted: 4790 },
  { year: "2027", historical: null, baseline: 5060, adjusted: 5240 },
  { year: "2028", historical: null, baseline: 5270, adjusted: 5610 },
  { year: "2029", historical: null, baseline: 5460, adjusted: 5890 },
  { year: "2030", historical: null, baseline: 5630, adjusted: 6080 },
  { year: "2031", historical: null, baseline: 5780, adjusted: 6240 },
];

export const MARKET_EVENTS = [
  { name: "Originator patent expiry (EU)", year: "2026", impact: "+4.0%", type: "Loss of exclusivity" },
  { name: "IL-23 class label expansion", year: "2027", impact: "+3.2%", type: "Label expansion" },
  { name: "Guideline update: earlier biologic use", year: "2028", impact: "+2.1%", type: "Guideline" },
  { name: "New oral entrant (TYK2)", year: "2029", impact: "−1.4%", type: "Competitive entry" },
];

export const DEFAULT_CHANNELS = [
  { id: "retail", name: "Retail", share: 18 },
  { id: "hospital", name: "Hospital", share: 42 },
  { id: "tender", name: "Tender", share: 28 },
  { id: "non-tender", name: "Non-tender", share: 12 },
];

// ---------- Penetration ----------

export type CurveMethod = "ooe" | "analogue" | "attribute" | "custom";

export const CURVE_METHODS: {
  id: CurveMethod;
  name: string;
  blurb: string;
  basis: string;
  tag?: string;
}[] = [
  {
    id: "ooe",
    name: "OOE",
    blurb: "Standard Sandoz curve by year since launch, based on observed uptake across international markets.",
    basis: "5-year penetration rates, Sandoz international",
  },
  {
    id: "analogue",
    name: "Analogue",
    blurb: "Borrow the uptake shape of a comparable biosimilar launch and rescale to this product.",
    basis: "Originator data from IQVIA",
  },
  {
    id: "attribute",
    name: "Attribute-based",
    blurb: "Score the product on weighted market attributes to derive peak share and speed of uptake.",
    basis: "Weights and parameters set by user",
    tag: "Beta",
  },
  {
    id: "custom",
    name: "Custom",
    blurb: "Enter penetration by year since launch directly for full control.",
    basis: "User-defined",
  },
];

/** Penetration of Sandoz share of molecule volume, % by year since launch (Y1..Y6) */
export const CURVES: Record<CurveMethod, number[]> = {
  ooe: [6, 15, 24, 30, 33, 34],
  analogue: [8, 19, 28, 34, 37, 38],
  attribute: [5, 13, 21, 27, 31, 33],
  custom: [5, 12, 20, 26, 30, 32],
};

export const ANALOGUES = [
  { name: "Adalimumab biosimilar — Germany", match: 86, peak: 38 },
  { name: "Etanercept biosimilar — France", match: 78, peak: 31 },
  { name: "Infliximab biosimilar — Italy", match: 71, peak: 29 },
];

export const ATTRIBUTES = [
  { name: "Portfolio breadth", weight: 25, score: 4 },
  { name: "Tender win likelihood", weight: 30, score: 4 },
  { name: "Device & presentation", weight: 15, score: 3 },
  { name: "Payer & guideline support", weight: 20, score: 3 },
  { name: "Time-to-market vs. peers", weight: 10, score: 5 },
];

// ---------- Pricing / GTN ----------

export const GTN_COMPONENTS = [
  { id: "originator", name: "Originator list price", kind: "price", value: 1180, unit: "USD / unit" },
  { id: "discount", name: "Biosimilar discount vs. originator", kind: "pct", value: 32, unit: "%" },
  { id: "rebates", name: "SDZ rebates", kind: "pct", value: 14, unit: "%" },
];

export const COGS_MARGIN = [
  { id: "cogs", name: "COGS per unit", value: 214, unit: "USD / unit" },
  { id: "margin", name: "Target gross margin", value: 62, unit: "%" },
];

export const PRICE_TREND = [
  { year: "2027", gross: 802, net: 690 },
  { year: "2028", gross: 786, net: 676 },
  { year: "2029", gross: 770, net: 662 },
  { year: "2030", gross: 755, net: 649 },
  { year: "2031", gross: 740, net: 636 },
];

// ---------- Outputs ----------

export type Scenario = "base" | "upside" | "downside";

export const SCENARIOS: { id: Scenario; name: string; note: string }[] = [
  { id: "base", name: "Base case", note: "OOE curve, 32% discount, 14% rebates" },
  { id: "upside", name: "Upside", note: "Analogue curve, earlier tender wins" },
  { id: "downside", name: "Downside", note: "Delayed launch, deeper discounting" },
];

/** Sandoz-only forecast. Volume in k units, net sales in USD m. */
export const OUTPUTS: Record<
  Scenario,
  { year: string; volume: number; netSales: number; share: number; gross: number }[]
> = {
  base: [
    { year: "2027", volume: 188, netSales: 82, share: 6, gross: 121 },
    { year: "2028", volume: 452, netSales: 198, share: 15, gross: 290 },
    { year: "2029", volume: 706, netSales: 301, share: 24, gross: 441 },
    { year: "2030", volume: 912, netSales: 375, share: 30, gross: 550 },
    { year: "2031", volume: 1034, netSales: 412, share: 33, gross: 604 },
  ],
  upside: [
    { year: "2027", volume: 251, netSales: 109, share: 8, gross: 160 },
    { year: "2028", volume: 563, netSales: 246, share: 19, gross: 361 },
    { year: "2029", volume: 833, netSales: 352, share: 28, gross: 516 },
    { year: "2030", volume: 1046, netSales: 431, share: 34, gross: 632 },
    { year: "2031", volume: 1184, netSales: 478, share: 38, gross: 701 },
  ],
  downside: [
    { year: "2027", volume: 94, netSales: 38, share: 3, gross: 57 },
    { year: "2028", volume: 331, netSales: 133, share: 11, gross: 199 },
    { year: "2029", volume: 548, netSales: 215, share: 18, gross: 322 },
    { year: "2030", volume: 721, netSales: 279, share: 23, gross: 417 },
    { year: "2031", volume: 832, netSales: 316, share: 26, gross: 475 },
  ],
};

export const KEY_INSIGHTS = [
  {
    tone: "positive",
    title: "Tender channel drives 46% of 2031 net sales",
    body: "Tender volumes ramp fastest from year 2 as Germany and Cluster 1 award cycles complete.",
  },
  {
    tone: "neutral",
    title: "Penetration is the most sensitive assumption",
    body: "A ±5 pt change in peak share moves cumulative 2027–31 net sales by roughly ±$128m.",
  },
  {
    tone: "caution",
    title: "Base net price reaches $636 per unit in 2031",
    body: "The price trend applies the 14% rebate assumption to a $740 gross price in 2031, rounded to whole dollars.",
  },
];
