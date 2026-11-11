import { FORECASTS, GEOGRAPHY_MAPPING } from "./forecast-data.ts";
import { toIsoTimestamp } from "./display.ts";
import { FORECAST_STEPS } from "./steps.ts";

// Illustrative review data, independent of published forecast data. Nothing here is connected to a server or the production calculation engine.

// ---------- Forecast-aligned modules ----------
// Review follows the Forecast input flow: step order and labels come from FORECAST_STEPS; sections use the Forecast page headings.
export const REVIEW_GROUPS = ["Baseline market", "Market events", "Channel split", "Launch", "Penetration", "Gross-to-net inputs"] as const;
export type ReviewGroup = typeof REVIEW_GROUPS[number];
export type ReviewModuleSlug = "configuration" | "market" | "penetration" | "pricing";
/** Review module keys are stable data keys; each maps to the Forecast step (in steps.ts) that owns those inputs. */
const MODULE_STEP: Record<ReviewModuleSlug, string> = {
  configuration: "scope", market: "market-estimation", penetration: "launch-details", pricing: "demand-revenue",
};
const stepLabel = (slug: ReviewModuleSlug) => FORECAST_STEPS.find((step) => step.slug === MODULE_STEP[slug])?.label ?? slug;
export const REVIEW_GROUP_MODULE: Record<ReviewGroup, ReviewModuleSlug> = {
  "Baseline market": "market", "Market events": "market", "Channel split": "market",
  "Launch": "penetration", "Penetration": "penetration", "Gross-to-net inputs": "pricing",
};
/** Forecast steps that hold input tables, in Forecast order, with their sections in Forecast order. */
export const REVIEW_MODULES: { slug: ReviewModuleSlug; label: string; groups: ReviewGroup[] }[] = (["market", "penetration", "pricing"] as const).map((slug) => ({
  slug, label: stepLabel(slug), groups: REVIEW_GROUPS.filter((group) => REVIEW_GROUP_MODULE[group] === slug),
}));
export const CONFIGURATION_LABEL = stepLabel("configuration");
export const REVIEW_GROUP_DESCRIPTIONS: Record<ReviewGroup, string> = {
  "Baseline market": "Epidemiology-based funnel: total population, prevalence, severity, diagnosed and treated share, and eligibility. A Historical trend forecast would show historical volume instead.",
  "Market events": "Year and volume impact of each event. Events adjust the baseline market. Adding or removing an event is a structural change.",
  "Channel split": "Share of the event-adjusted market by channel. Shares total 100%.",
  "Launch": "Launch date. Penetration is measured from launch.",
  "Penetration": "Penetration methodology and the Sandoz share of molecule volume by year since launch.",
  "Gross-to-net inputs": "Originator benchmark: originator price, biosimilar discount, SDZ rebates and COGS per unit. Cost plus: COGS per unit and target gross margin.",
};
export type ReviewKind = "patients" | "rate" | "share" | "sku-split" | "vials" | "price" | "gtn" | "quantity" | "impact" | "date" | "text";
export type ReviewValue = { year: number; base: number | string; proposed: number | string };
export type CountryChange = {
  country: string;
  values: ReviewValue[];
  // Complete share sets, including unchanged routes, at each model month.
  shareSets?: { month: string; values: number[] }[];
};
export type AssumptionChange = {
  id: string; group: ReviewGroup; label: string; kind: ReviewKind; unit: string;
  route?: "IV" | "SC"; editor: string; editedAt: string; reason: string;
  /** One value per market instead of a time series (dates, names, order of entry). */
  scalar?: boolean;
  countries: CountryChange[];
};

// ---------- Scope ----------
export type ScopeMarket = { country: string; cluster: string; type: "Primary" | "Secondary" };
export type ReviewScope = {
  product: string; molecule: string; therapyArea: string; indication: string; workstream: string; category: string;
  cycle: string; programStage: string; horizon: string; scenarios: string[]; launch: string;
  methodology: string; pricingMethodology: string; markets: ScopeMarket[]; mappingNote?: string;
};
export const SCOPE_SECTIONS = [
  { id: "scope:product", label: "Product information" },
  { id: "scope:program", label: "Program details" },
  { id: "scope:scenarios", label: "Scenarios" },
  { id: "scope:geography", label: "Geography & market mapping" },
] as const;

export type StructuralKind = "market-added" | "market-removed" | "market-promoted" | "market-reclassified" | "horizon-changed"
  | "category-changed" | "program-stage-changed" | "scenarios-changed" | "segmentation-introduced"
  | "channel-added" | "channel-removed" | "event-added" | "event-removed" | "event-modified" | "methodology-changed" | "pricing-method-changed";
/** Append-only record of a change to the forecast's scope or input structure, as opposed to a value in an input table. */
export type StructuralChange = {
  id: string; kind: StructuralKind;
  /** "configuration" for scope changes, otherwise the Forecast step that owns the section. */
  module: ReviewModuleSlug; section: string; subject: string;
  before: string; after: string; market?: string; cluster?: string;
  /** For an added event or channel: the parameters it brings. They are part of the addition and cannot be edited in this version. */
  parameterIds?: string[];
  by: string; at: string; reason: string;
};
export const STRUCTURAL_LABELS: Record<StructuralKind, string> = {
  "market-added": "Market added", "market-removed": "Market removed", "market-promoted": "Market made primary", "market-reclassified": "Market re-mapped",
  "horizon-changed": "Horizon changed", "category-changed": "Product category changed", "program-stage-changed": "Program stage changed", "scenarios-changed": "Scenarios changed",
  "segmentation-introduced": "Segmentation introduced",
  "channel-added": "Channel added", "channel-removed": "Channel removed", "event-added": "Market event added", "event-removed": "Market event removed",
  "event-modified": "Market event modified", "methodology-changed": "Market estimation approach changed", "pricing-method-changed": "Pricing method changed",
};
export type ChangeNature = "added" | "removed" | "modified";
/** Whether a structural change added something, removed something or modified what was already there. */
export function structuralNature(kind: StructuralKind): ChangeNature {
  if (["market-added", "event-added", "channel-added", "segmentation-introduced"].includes(kind)) return "added";
  if (["market-removed", "event-removed", "channel-removed"].includes(kind)) return "removed";
  return "modified";
}
/**
 * Only product, molecule, therapy area, indication and workstream are fixed for a forecast.
 * Everything else about its setup is a structural change when it differs from the version it derives from.
 */
export const STRUCTURAL_CATEGORIES: { id: string; label: string; description: string; kinds: StructuralKind[] }[] = [
  { id: "markets", label: "Markets & geography", description: "Markets added, removed, made primary or re-mapped.", kinds: ["market-added", "market-removed", "market-promoted", "market-reclassified"] },
  { id: "setup", label: "Forecast setup", description: "Product category, program stage, horizon and scenarios.", kinds: ["category-changed", "program-stage-changed", "horizon-changed", "scenarios-changed"] },
  { id: "methodology", label: "Methodology", description: "Market estimation approach (for example Epidemiology-based to Historical trend) and pricing method.", kinds: ["methodology-changed", "pricing-method-changed"] },
  { id: "events", label: "Market events", description: "Events added, removed or modified.", kinds: ["event-added", "event-removed", "event-modified"] },
  { id: "channels", label: "Channel split & segmentation", description: "Channels added or removed, and segmentation introduced.", kinds: ["segmentation-introduced", "channel-added", "channel-removed"] },
];
export function applyScopeChanges(markets: ScopeMarket[], changes: StructuralChange[]): ScopeMarket[] {
  let next = markets.map((market) => ({ ...market }));
  for (const change of [...changes].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) {
    if (!change.market) continue;
    if (change.kind === "market-added" && !next.some((item) => item.country === change.market)) next.push({ country: change.market, cluster: change.cluster ?? "Not mapped", type: "Primary" });
    if (change.kind === "market-removed") next = next.filter((item) => item.country !== change.market);
    if (change.kind === "market-promoted") next = next.map((item) => item.country === change.market ? { ...item, type: "Primary" } : item);
    if (change.kind === "market-reclassified") next = next.map((item) => item.country === change.market ? { ...item, cluster: change.cluster ?? item.cluster } : item);
  }
  return next;
}

export type ReviewForecast = {
  id: string; product: string; version: string; scenario: string; owner: string;
  methodology?: string; pricingMethodology?: string;
  assignedBy: string; due: string; changes: AssumptionChange[];
  /** Scope as loaded at the start of this update; apply a version's structural changes for its current scope. */
  scope: ReviewScope;
  /** Every configured input table as loaded in the Base version: only the Base markets, without anything added later. */
  baseModel: AssumptionChange[];
};

// ---------- Periods ----------
export const FIRST_PERIOD = 2023;
export const LAST_ACTUAL_PERIOD = 2025;
export const LAST_PERIOD = 2031;
const PERIODS = Array.from({ length: LAST_PERIOD - FIRST_PERIOD + 1 }, (_, index) => FIRST_PERIOD + index);
export const periodPhase = (year: number) => year <= LAST_ACTUAL_PERIOD ? "Historical" : "Forecast";

// ---------- Seed definitions ----------
type Base = number | string | ((market: number, year: number) => number | string);
type AssumptionDef = { id: string; group: ReviewGroup; label: string; kind: ReviewKind; unit: string; scalar?: boolean; /** One value for the whole forecast instead of one per market. */ global?: boolean; base: Base };
type SeedEdit = { id: string; markets: string[]; from?: number; to?: number; after: number | string; at: string; reason: string; by?: string };
type Seed = { defs: AssumptionDef[]; edits: SeedEdit[]; initialMarkets: string[]; lateMarkets: string[]; lateDefs: string[]; retiredDefs: string[]; structural: Omit<StructuralChange, "id">[]; currency: string };

function inputEditor(id: string) {
  // Stable example assignments for the shared working forecast.
  if (["launch", "penetration", "pen-method", "price", "originator-discount", "gtn", "tpc", "gm"].includes(id)) return "Mariana Costa";
  if (["population", "prevalence", "severity", "event-il23-year", "event-patent-year", "event-tyk2-year", "segment-retail", "segment-hospital", "segment-tender", "segment-non-tender"].includes(id)) return "Pedro Alves";
  return "Sofia Martins";
}
const flat = (value: number, history = 0) => (_: number, year: number) => year <= LAST_ACTUAL_PERIOD ? value - history * (LAST_ACTUAL_PERIOD + 1 - year) : value;
/** Market events from the Forecast page, plus the one added in the update (its tables exist only in the latest version). */
const EVENTS = [
  { id: "patent", name: "Originator patent expiry (EU)", type: "Loss of exclusivity", year: "2026", impact: 4.0 },
  { id: "il23", name: "IL-23 class label expansion", type: "Label expansion", year: "2027", impact: 3.2 },
  { id: "guideline", name: "Guideline update: earlier biologic use", type: "Guideline", year: "2028", impact: 2.1 },
  { id: "tyk2", name: "New oral entrant (TYK2)", type: "Competitive entry", year: "2029", impact: -1.4 },
  { id: "entrant", name: "New ustekinumab biosimilar entrant", type: "Competitive entry", year: "2028", impact: -1.8 },
];
/** Name and type of each market event, by the key used in its parameter ids (event-<key>-year). */
export const EVENT_META: Record<string, { name: string; type: string }> = Object.fromEntries(EVENTS.map((event) => [event.id, { name: event.name, type: event.type }]));
const def = (id: string, group: ReviewGroup, label: string, kind: ReviewKind, unit: string, base: Base, scalar = false): AssumptionDef => ({ id, group, label, kind, unit, base, scalar });

const evt = (id: string, label: string, kind: ReviewKind, unit: string, base: Base): AssumptionDef => ({ ...def(id, "Market events", label, kind, unit, base, true), global: true });
const MARKETS = {
  "sdz-ustekinumab": ["Germany", "France", "United Kingdom", "Italy", "Spain", "Belgium"],
  "sdz-edaravone": ["Germany", "United Kingdom", "Belgium"],
} as const;
// Total population in millions. The Ustekinumab markets add up to the 388.4m shown in the Forecast's epidemiology funnel (EU5 + Belgium).
const POPULATION_M: Record<string, number> = { Germany: 95.6, France: 78.2, "United Kingdom": 78.1, Italy: 67.5, Spain: 55.6, Belgium: 13.4 };
// Sandoz penetration by calendar year after launch (Year 1 to Year 5 inside the horizon). Ustekinumab follows the Forecast's OOE curve.
const OOE_CURVE = [6, 15, 24, 30, 33];
const GENERIC_CURVE = [4, 10, 16, 22, 25];
/** Channel share by market: existing markets start from `before`; Belgium (index 5, added in the update) is loaded with `after` from 2027. */
const channel = (before: number, after: number) => (market: number, year: number) => market === 5 && year >= 2027 ? after : before;
const penetrationCurve = (curve: number[]) => (_: number, year: number) => year < 2027 ? 0 : curve[year - 2027];

/** Input tables use the Forecast's own fields: epidemiology funnel, market events, channel split, launch, penetration and pricing. */
function sharedDefs(forecastId: string): AssumptionDef[] {
  const markets = MARKETS[forecastId as keyof typeof MARKETS] as readonly string[];
  const psoriasis = forecastId === "sdz-ustekinumab";
  return [
    def("population", "Baseline market", "Total population", "quantity", "m", (market) => POPULATION_M[markets[market]]),
    psoriasis ? def("prevalence", "Baseline market", "Prevalence of plaque psoriasis", "rate", "%", flat(1.6)) : def("prevalence", "Baseline market", "Prevalence of ALS", "quantity", "per 100,000", flat(6)),
    ...(psoriasis ? [def("severity", "Baseline market", "Moderate-to-severe (% of prevalent)", "rate", "%", flat(20))] : []),
    def("treated", "Baseline market", psoriasis ? "Diagnosed & treated systemically" : "Diagnosed & treated", "rate", "%", flat(psoriasis ? 50 : 80)),
    def("eligible", "Baseline market", psoriasis ? "Biologic-eligible" : "Eligible for treatment", "rate", "%", flat(psoriasis ? 70 : 60)),
    ...(psoriasis ? [
      // The Forecast's market events, each with a year and a volume impact. The guideline event is removed and the entrant is added during the update.
      ...EVENTS.flatMap((event) => [evt(`event-${event.id}-year`, `${event.name} · Year`, "text", "text", event.year), evt(`event-${event.id}-impact`, `${event.name} · Volume impact`, "impact", "%", event.impact)]),
      // Belgium joins during the update, so it is loaded with the new split from 2027 instead of being edited.
      def("segment-retail", "Channel split", "Retail", "share", "%", channel(18, 16)),
      def("segment-hospital", "Channel split", "Hospital", "share", "%", channel(42, 40)),
      def("segment-tender", "Channel split", "Tender", "share", "%", channel(28, 40)),
      def("segment-non-tender", "Channel split", "Non-tender", "share", "%", channel(12, 0)),
      // Added later in the update: from 2027 it takes 4% of the event-adjusted market in every market.
      def("segment-specialty", "Channel split", "Specialty pharmacy", "share", "%", (_: number, year: number) => year >= 2027 ? 4 : 0),
    ] : []),
    def("launch", "Launch", "Launch date", "date", "date", psoriasis ? "2027-03-01" : "2027-09-01", true),
    def("pen-method", "Penetration", "Penetration methodology", "text", "text", "OOE", true),
    def("penetration", "Penetration", `${psoriasis ? "Biosimilar" : "Generic"} penetration (Sandoz share of molecule volume)`, "share", "%", penetrationCurve(psoriasis ? OOE_CURVE : GENERIC_CURVE)),
  ];
}
const BENCHMARK_PRICING = [
  def("price", "Gross-to-net inputs", "Originator price", "price", "USD/unit", flat(1180)),
  def("originator-discount", "Gross-to-net inputs", "Biosimilar discount vs. originator", "rate", "%", flat(32)),
  def("gtn", "Gross-to-net inputs", "SDZ rebates", "gtn", "%", flat(14)),
  def("tpc", "Gross-to-net inputs", "COGS per unit", "price", "USD/unit", flat(214)),
];
const COST_PLUS_PRICING = [
  def("price", "Gross-to-net inputs", "COGS per unit", "price", "USD/unit", flat(150)),
  def("gm", "Gross-to-net inputs", "Target gross margin", "rate", "%", flat(60)),
];

// Each edit lists the markets and periods it touches. Edits are applied oldest first, so the latest edit is the current value.
const T = (day: number, time: string) => `2026-11-${String(day).padStart(2, "0")}T${time}:00.000Z`;
const ex = (id: string, markets: string[], from: number | undefined, to: number | undefined, after: number | string, at: string, reason: string, by?: string): SeedEdit => ({ id, markets, from, to, after, at, reason, by });
// Edits apply to the markets that already existed; the added market (Belgium) has no modifications.
const ALL_USTEKINUMAB = MARKETS["sdz-ustekinumab"].filter((market) => market !== "Belgium") as string[];
const SEEDS: Record<string, Seed> = {
  "sdz-ustekinumab": {
    currency: "USD", initialMarkets: ["Germany", "France", "United Kingdom", "Italy", "Spain"], lateMarkets: ["Belgium"],
    lateDefs: ["segment-specialty", "event-entrant-year", "event-entrant-impact"], retiredDefs: ["event-guideline-year", "event-guideline-impact"],
    defs: [...sharedDefs("sdz-ustekinumab"), ...BENCHMARK_PRICING],
    edits: [
      ex("severity", ["Germany"], 2027, 2027, 22, T(2, "09:00"), "Initial adjustment using the regional registry.", "Mariana Costa"),
      ex("severity", ["Germany"], 2027, 2027, 23, T(2, "10:00"), "Included additional moderate-to-severe patients from market access evidence.", "Pedro Alves"),
      ex("severity", ["Germany"], 2027, 2027, 24, T(3, "09:30"), "Updated the moderate-to-severe share using the latest registry figures."),
      ex("severity", ["France"], 2027, 2027, 21, T(3, "09:45"), "Aligned with the French registry update.", "Pedro Alves"),
      ex("severity", ["France"], 2027, 2027, 22, T(3, "10:05"), "Raised after the dermatology survey results.", "Sofia Martins"),
      ex("prevalence", ["Italy"], 2027, undefined, 1.7, T(3, "10:15"), "Updated prevalence using the national psoriasis registry.", "Sofia Martins"),
      ex("prevalence", ["Italy"], 2029, undefined, 1.9, T(3, "11:30"), "Raised prevalence from 2029 after the registry's updated projection.", "Pedro Alves"),
      ex("treated", ["Spain", "Italy"], 2027, undefined, 52, T(3, "10:12"), "Raised the treated share in Spain and Italy after the new access agreements.", "Sofia Martins"),
      ex("eligible", ["United Kingdom"], 2028, undefined, 68, T(3, "10:25"), "Reflected the narrower NICE eligibility criteria from 2028.", "Mariana Costa"),
      ex("launch", ["France"], undefined, undefined, "2027-05-01", T(3, "12:11"), "Brought launch forward to May after the reimbursement decision.", "Mariana Costa"),
      ex("launch", ["Italy"], undefined, undefined, "2027-04-01", T(3, "12:12"), "Brought launch forward to April after the regional listing.", "Mariana Costa"),
      ex("penetration", ["France"], 2027, 2027, 5, T(3, "12:41"), "Lowered year-one penetration to reflect tender timing.", "Mariana Costa"),
      ex("price", ["France", "Italy"], 2027, undefined, 1150, T(3, "13:21"), "Aligned the originator price with the French and Italian list prices.", "Mariana Costa"),
      ex("originator-discount", ["United Kingdom"], 2027, undefined, 30, T(3, "13:31"), "Smaller discount in the UK after the originator's price response.", "Mariana Costa"),
      ex("prevalence", ["Germany"], 2027, undefined, 1.8, T(3, "10:00"), "Updated prevalence using the latest registry figures."),
      ex("treated", ["Germany"], 2027, undefined, 55, T(3, "10:10"), "Increased the treated share to reflect wider access to specialist care."),
      ex("eligible", ["Germany"], 2027, undefined, 72, T(3, "10:20"), "Updated eligibility to reflect the revised treatment criteria."),
      ex("event-il23-year", ["All markets"], undefined, undefined, "2028", T(3, "11:00"), "Moved the label expansion to 2028 to reflect the revised regulatory timeline.", "Pedro Alves"),
      ex("event-il23-impact", ["All markets"], undefined, undefined, 4.8, T(3, "11:10"), "Increased the event impact to reflect the broader label expected.", "Sofia Martins"),
      ex("event-tyk2-impact", ["All markets"], undefined, undefined, -1.0, T(3, "11:20"), "Reduced the expected impact of the oral entrant after the latest launch guidance.", "Sofia Martins"),
      ex("segment-retail", ALL_USTEKINUMAB, 2027, undefined, 16, T(3, "11:40"), "Reduced the retail allocation to reflect a shift in demand towards hospitals and tenders."),
      ex("segment-hospital", ALL_USTEKINUMAB, 2027, undefined, 40, T(3, "11:50"), "Reduced the hospital allocation to make room for the new specialty pharmacy channel."),
      ex("segment-tender", ALL_USTEKINUMAB, 2027, undefined, 40, T(3, "12:00"), "Tender takes over the volume of the removed non-tender channel."),
      ex("segment-non-tender", ALL_USTEKINUMAB, 2027, undefined, 0, T(3, "12:05"), "Non-tender channel removed; its volume moves to Tender."),
      ex("launch", ["Germany"], undefined, undefined, "2027-06-01", T(3, "12:10"), "Moved launch to June to reflect the updated market access timeline."),
      ex("penetration", ["Germany"], 2027, 2027, 4, T(3, "12:40"), "Lowered year-one penetration because of the later launch date."),
      ex("price", ["Germany"], 2027, undefined, 1120, T(3, "13:20"), "Reduced the originator price to reflect the revised pricing outlook."),
      ex("originator-discount", ["Germany"], 2027, undefined, 36, T(3, "13:30"), "Increased the discount versus the originator to reflect stronger price competition."),
      ex("gtn", ["Germany"], 2027, undefined, 18, T(3, "13:40"), "Increased SDZ rebates to reflect the revised tender terms."),
      ex("tpc", ["Germany"], 2027, undefined, 224, T(3, "13:50"), "Increased COGS per unit to reflect the revised cost assumption."),
    ],
    structural: [
      { kind: "program-stage-changed", module: "configuration", section: "Program details", subject: "Program stage",
        before: "L-3 (three years before launch)", after: "After L-3 (within three years of launch)", by: "Mariana Costa", at: T(2, "13:30"), reason: "The L-3 milestone has passed and launch is now within three years, so the forecast moves to the After L-3 stage." },
      { kind: "market-added", module: "configuration", section: "Geography & market mapping", subject: "Belgium", market: "Belgium", cluster: "Cluster 1",
        before: "Not in the forecast (covered by Rest of Europe scale-up)", after: "Added as a primary market, forecast directly", by: "Sofia Martins", at: T(2, "14:00"), reason: "Belgium reimbursement timing now differs enough from EU5 to forecast it directly." },
      { kind: "market-removed", module: "configuration", section: "Geography & market mapping", subject: "Rest of Europe", market: "Rest of Europe",
        before: "Secondary market, scaled up from EU5", after: "Removed from the forecast", by: "Sofia Martins", at: T(2, "14:10"), reason: "Belgium is now forecast directly and the remaining markets are out of scope for this update." },
      { kind: "event-added", module: "market", section: "Market events", subject: "New ustekinumab biosimilar entrant", parameterIds: ["event-entrant-year", "event-entrant-impact"],
        before: "Not in the event list", after: "Added: Competitive entry · 2028 · −1.8% volume impact", by: "Pedro Alves", at: T(2, "15:00"), reason: "A competing ustekinumab biosimilar launch is now expected and must be modelled as its own event." },
      { kind: "event-removed", module: "market", section: "Market events", subject: "Guideline update: earlier biologic use", parameterIds: ["event-guideline-year", "event-guideline-impact"],
        before: "Guideline · 2028 · +2.1% volume impact", after: "Removed from the event list", by: "Pedro Alves", at: T(2, "15:20"), reason: "The guideline change is no longer expected within the forecast horizon." },
      { kind: "channel-added", module: "market", section: "Channel split", subject: "Specialty pharmacy", parameterIds: ["segment-specialty"],
        before: "Retail, Hospital, Tender and Non-tender", after: "Specialty pharmacy added: 4% of the event-adjusted market in 2027–2031 (to the end of the forecast)", by: "Sofia Martins", at: T(2, "16:00"), reason: "Specialty pharmacies now dispense a material share of volume." },
      { kind: "channel-removed", module: "market", section: "Channel split", subject: "Non-tender", parameterIds: ["segment-non-tender"],
        before: "Non-tender: 12% of the event-adjusted market in 2026–2031", after: "Removed in 2027–2031 (to the end of the forecast); its volume moves to Tender", by: "Sofia Martins", at: T(2, "16:10"), reason: "Direct non-tender contracts are now handled through tenders." },
    ],
  },
  "sdz-edaravone": {
    currency: "USD", initialMarkets: ["Germany", "United Kingdom", "Belgium"], lateMarkets: [], lateDefs: [], retiredDefs: [],
    defs: [...sharedDefs("sdz-edaravone"), ...COST_PLUS_PRICING],
    edits: [
      ex("price", ["Germany"], 2027, undefined, 140, T(2, "10:15"), "Reduced COGS per unit to reflect the revised cost assumption.", "Lukas Fischer"),
      ex("price", ["United Kingdom"], 2027, undefined, 145, T(2, "11:05"), "Set COGS per unit for the UK supply route.", "Lukas Fischer"),
      ex("gm", ["Belgium"], 2028, undefined, 61, T(2, "11:20"), "Lower margin target for Belgium after the tender outcome.", "Lukas Fischer"),
      ex("gm", ["Germany"], 2027, undefined, 62, T(2, "10:15"), "Increased the target gross margin to reflect the updated pricing objective.", "Lukas Fischer"),
    ],
    structural: [],
  },
};

function baseValue(base: Base, market: number, year: number) { return typeof base === "function" ? base(market, year) : base; }
function seedMarkets(forecastId: string, number: number) {
  const seed = SEEDS[forecastId];
  const all = MARKETS[forecastId as keyof typeof MARKETS] as readonly string[];
  return all.filter((market) => !seed.lateMarkets.includes(market) || number >= 3);
}
function buildModel(forecastId: string, markets: readonly string[], number = Infinity): AssumptionChange[] {
  const all = MARKETS[forecastId as keyof typeof MARKETS] as readonly string[];
  const seed = SEEDS[forecastId];
  // Tables for a channel or event added during the update exist only from the latest version; those of a removed event stop there.
  const defs = seed.defs.filter((item) => (!seed.lateDefs.includes(item.id) || (number !== Infinity && number >= 3)) && (!seed.retiredDefs.includes(item.id) || number === Infinity || number < 3));
  return defs.map((item) => ({
    id: item.id, group: item.group, label: item.label, kind: item.kind, unit: item.unit, scalar: item.scalar || undefined,
    editor: inputEditor(item.id), editedAt: T(1, "09:00"), reason: "",
    countries: (item.global ? ["All markets"] : markets).map((country) => ({ country, values: (item.scalar ? [2027] : PERIODS).map((year) => {
      const value = baseValue(item.base, all.indexOf(country), year);
      return { year, base: value, proposed: value };
    }) })),
  }));
}
/** Replays seeded edits oldest first onto the Base model, so the latest edit is the working value and none are merged. */
function seedVersion(forecastId: string, number: number, latest: number) {
  const seed = SEEDS[forecastId];
  const model = buildModel(forecastId, seedMarkets(forecastId, number), number);
  const keep = number === 1 ? [] : number === latest ? null : ["severity", "prevalence"];
  const edits = seed.edits.filter((edit) => !keep || keep.includes(edit.id)).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const audit: ReviewAuditEntry[] = [];
  edits.forEach((edit, index) => {
    const change = model.find((item) => item.id === edit.id)!;
    let applied = false;
    for (const market of edit.markets) {
      const country = change.countries.find((item) => item.country === market);
      if (!country) continue;
      const cells = country.values.filter((value) => (edit.from === undefined || value.year >= edit.from) && (edit.to === undefined || value.year <= edit.to))
        .map((value) => { const before = value.proposed; value.proposed = edit.after; return { year: value.year, before, after: edit.after }; });
      if (!cells.length) continue;
      applied = true;
      const first = cells[0], last = cells[cells.length - 1];
      audit.push({
        id: `${forecastId}:v${number}:${edit.id}:${market}:${index}`, kind: "assumption", assumptionId: edit.id, assumption: change.label,
        country: market, year: first.year, ...(last.year !== first.year ? { yearTo: last.year } : {}), cells, before: first.before, after: first.after,
        unit: change.unit, by: edit.by ?? inputEditor(edit.id), at: edit.at, reason: edit.reason, originVersion: number,
      });
    }
    // A market missing from this version (for example one added later) leaves the table untouched.
    if (applied) { change.editor = edit.by ?? inputEditor(edit.id); change.editedAt = edit.at; change.reason = edit.reason; }
  });
  const changes = model.filter((item) => item.countries.some((country) => country.values.some((value) => value.base !== value.proposed)));
  // Structural changes are cumulative against the Base: an intermediate iteration holds the ones made so far.
  const early: StructuralKind[] = ["program-stage-changed"];
  const structural = number === 1 ? [] : seed.structural.filter((item) => number === latest || early.includes(item.kind))
    .map((item, index): StructuralChange => ({ ...item, id: `${forecastId}:v${number}:structure:${index}` }));
  return { model, changes, audit, structural };
}

const FORECAST_DETAILS: Record<string, { owner: string; assignedBy: string; due: string; scenario: string; methodology: string; pricingMethodology: string; programStage: string; latest: number }> = {
  "sdz-ustekinumab": { owner: "Nalina S.", assignedBy: "Ana Silva · Country Accountable", due: "11 November 2026", scenario: "Illustrative input example", methodology: "Epidemiology-based", pricingMethodology: "Originator benchmark", programStage: "L-3", latest: 3 },
  "sdz-edaravone": { owner: "Rishabh K.", assignedBy: "Julia Weber · Country Accountable", due: "14 November 2026", scenario: "Illustrative cost-plus example", methodology: "Epidemiology-based", pricingMethodology: "Cost plus", programStage: "Initial", latest: 2 },
};
function seedScope(forecastId: string, methodology: string, pricingMethodology: string, programStage: string): ReviewScope {
  const summary = FORECASTS.find((item) => item.id === forecastId)!;
  const seed = SEEDS[forecastId];
  const mapped = forecastId === "sdz-ustekinumab";
  const all = MARKETS[forecastId as keyof typeof MARKETS] as readonly string[];
  const markets: ScopeMarket[] = mapped
    ? GEOGRAPHY_MAPPING.filter((item) => !seed.lateMarkets.includes(item.country)).map((item) => ({ country: item.country, cluster: item.cluster, type: seed.initialMarkets.includes(item.country) || !(all as readonly string[]).includes(item.country) ? item.type as ScopeMarket["type"] : "Secondary" }))
    : all.map((country) => ({ country, cluster: "Not mapped", type: "Primary" as const }));
  return {
    product: summary.product, molecule: summary.molecule, therapyArea: summary.therapyArea, indication: summary.indication, workstream: "Not specified", category: summary.category,
    cycle: "Q4 2026", programStage, horizon: "5 years from launch", scenarios: ["Base case", "Upside", "Downside"], launch: summary.launch,
    methodology, pricingMethodology, markets,
    mappingNote: mapped ? undefined : "No country mapping is saved for this forecast in Configuration.",
  };
}
export const REVIEW_FORECASTS: ReviewForecast[] = Object.keys(SEEDS).map((id) => {
  const detail = FORECAST_DETAILS[id];
  const summary = FORECASTS.find((item) => item.id === id)!;
  const latest = seedVersion(id, detail.latest, detail.latest);
  return {
    id, product: summary.product, version: `v${detail.latest}`, scenario: detail.scenario, owner: detail.owner, methodology: detail.methodology,
    pricingMethodology: detail.pricingMethodology, assignedBy: detail.assignedBy, due: detail.due, changes: latest.changes,
    scope: seedScope(id, detail.methodology, detail.pricingMethodology, detail.programStage), baseModel: buildModel(id, seedMarkets(id, 1), 1),
  };
});


export function validateChange(change: AssumptionChange): string[] {
  const errors: string[] = [];
  if (!change.editor.trim()) errors.push("The person who changed this assumption must be recorded.");
  if (!change.reason.trim()) errors.push("A reason is required for every changed assumption.");
  if (change.route && change.route !== "IV" && change.route !== "SC") errors.push("An assumption must refer to either IV or SC, never both.");
  for (const country of change.countries) {
    for (const value of country.values) {
      const context = `${country.country}, ${value.year}`;
      if (typeof value.proposed === "string") continue;
      if (!Number.isFinite(value.proposed)) errors.push(`${context}: value must be a finite number.`);
      else if (["rate", "share", "sku-split", "gtn"].includes(change.kind) && (value.proposed < 0 || value.proposed > 100)) errors.push(`${context}: percentage must be between 0% and 100%.`);
      else if (change.kind === "impact") { if (value.proposed < -100 || value.proposed > 100) errors.push(`${context}: impact must be between -100% and 100%.`); }
      else if (value.proposed < 0) errors.push(`${context}: ${change.label.toLowerCase()} cannot be negative.`);
    }
    for (const set of country.shareSets ?? []) {
      const total = set.values.reduce((a, b) => a + b, 0);
      if (set.values.some((value) => !Number.isFinite(value) || value < 0 || value > 100)) errors.push(`${country.country}, ${set.month}: every treatment share must be between 0% and 100%.`);
      if (Math.abs(total - 100) > 0.000001) errors.push(`${country.country}, ${set.month}: IV + SC = ${total}%. Treatment shares must total 100%.`);
    }
  }
  return errors;
}

export function formatReviewValue(value: number | string, unit: string, difference = false) {
  if (typeof value === "string") return unit === "date" ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(value)) : value;
  return `${difference && value > 0 ? "+" : ""}${Number(value.toFixed(2)).toLocaleString("en-US")}${difference && unit === "%" ? " pp" : unit === "%" ? "%" : ` ${unit}`}`;
}

export function formatReviewDifference(base: number | string, proposed: number | string, unit: string) {
  if (unit === "date") {
    const days = Math.round((Date.parse(String(proposed)) - Date.parse(String(base))) / 86400000);
    return `${days > 0 ? "+" : ""}${days} days`;
  }
  return typeof base === "number" && typeof proposed === "number" ? formatReviewValue(proposed - base, unit, true) : base === proposed ? "Unchanged" : "Changed";
}

export type ReviewUser = { id: string; name: string; specialty: string; stage: "country" | "region" | "owner" };
export const REVIEW_USERS: ReviewUser[] = [
  { id: "mariana", name: "Mariana Costa", specialty: "Country pricing", stage: "country" },
  { id: "pedro", name: "Pedro Alves", specialty: "Country market access", stage: "country" },
  { id: "sofia", name: "Sofia Martins", specialty: "Regional market access", stage: "region" },
];
export type ReviewDecision = { status: "Accepted" | "Sent back"; reason: string; by: string; at: string };
export type ReviewContribution = { id: string; assumptionId: string; by: string; specialty: string; reason: string; at: string };
export type ReviewCompletion = { by: string; at: string };
export type ReviewAuditEntry = {
  id: string; kind: "assumption" | "contribution" | "submission" | "decision" | "version" | "legacy-review";
  assumptionId?: string; assumption: string; country?: string; year?: number;
  /** Last period of an edit that set a range of periods (year is the first). */
  yearTo?: number;
  /** Every period the edit touched, with the value before and after. */
  cells?: { year: number; before: number | string; after: number | string }[]; route?: "IV" | "SC";
  before?: number | string; after?: number | string; unit?: string; by: string; at: string; reason: string; originVersion: number;
};
export type ReviewVersion = {
  workflowSchema: 3;
  id: string; forecastId: string; number: number; label: string; savedBy: string; savedAt: string;
  basedOn?: string; assumptions: AssumptionChange[]; changes: AssumptionChange[]; decisions: Record<string, ReviewDecision>;
  contributions: ReviewContribution[]; audit: ReviewAuditEntry[]; structural: StructuralChange[];
  submitted?: ReviewCompletion;
  ownerDecision?: ReviewCompletion & { status: "Approved" | "Rejected"; reason: string };
};

export function reviewCurrency(forecastId: string) { return forecastId === "sdz-edaravone" ? "EUR" : "USD"; }

function loadedModel(forecastId: string, changes: AssumptionChange[]): AssumptionChange[] {
  return (REVIEW_FORECASTS.find((item) => item.id === forecastId)?.baseModel ?? []).map((original) => {
    const changed = changes.find((item) => item.id === original.id);
    if (changed) return structuredClone(changed);
    return structuredClone(original);
  });
}

function changeAudit(changes: AssumptionChange[], number: number, fallbackAt: string): ReviewAuditEntry[] {
  return changes.flatMap((change) => change.countries.flatMap((country) => country.values
    .filter((value) => value.base !== value.proposed)
    .map((value) => ({
      id: `${number}:${change.id}:${country.country}:${value.year}`, kind: "assumption" as const,
      assumptionId: change.id, assumption: change.label, country: country.country, year: value.year,
      route: change.route, before: value.base, after: value.proposed, unit: change.unit,
      by: change.editor, at: toIsoTimestamp(change.editedAt) ?? fallbackAt,
      reason: change.reason, originVersion: number,
    }))));
}

export function initialReviewVersions(): ReviewVersion[] {
  return REVIEW_FORECASTS.flatMap((forecast) => {
    const latest = Number(forecast.version.slice(1));
    return Array.from({ length: latest }, (_, index): ReviewVersion => {
      const number = index + 1;
      const seed = seedVersion(forecast.id, number, latest);
      // Saved 30 minutes after its latest recorded edit; the Base case is saved before any edit.
      const lastEdit = Math.max(Date.parse("2026-11-01T09:00:00.000Z"), ...seed.audit.map((entry) => Date.parse(entry.at)), ...seed.structural.map((entry) => Date.parse(entry.at)));
      const savedAt = new Date(lastEdit + 30 * 60000).toISOString();
      const version: ReviewVersion = {
        workflowSchema: 3, id: `${forecast.id}:v${number}`, forecastId: forecast.id, number,
        label: number === 1 ? "Base case" : number === latest ? forecast.scenario : `Team iteration ${number}`,
        savedBy: seed.changes[0]?.editor ?? "Mariana Costa", savedAt, assumptions: seed.model, changes: seed.changes, decisions: {}, contributions: [], audit: seed.audit, structural: seed.structural,
      };
      if (forecast.id === "sdz-edaravone" && number === latest) {
        version.submitted = { by: "Lukas Fischer", at: "2026-11-03T14:00:00.000Z" };
        version.audit.push({ id: `${version.id}:submission`, kind: "submission", assumption: "Version submitted for approval",
          by: "Lukas Fischer", at: version.submitted.at, reason: "Team iterations complete; tender update aligned internally.", originVersion: number });
      }
      return version;
    });
  });
}


export function reviewVersionStatus(version: ReviewVersion) {
  return version.ownerDecision?.status ?? (version.submitted ? "Awaiting Approver approval" : version.number === 1 && !version.changes.length ? "Base case" : "Team iteration");
}

/**
 * Display numbers: the Base is 1; team iterations are 1.1, 1.2, ... until the Approver approves one,
 * and that approved version becomes 2 (its later iterations are 2.1, 2.2, ...).
 */
export function versionLabels(versions: ReviewVersion[]): Record<string, string> {
  const labels: Record<string, string> = {};
  let major = 1, minor = 0;
  [...versions].sort((a, b) => a.number - b.number).forEach((item, index) => {
    if (index === 0) { labels[item.id] = "1"; return; }
    if (item.ownerDecision?.status === "Approved") { major += 1; minor = 0; labels[item.id] = String(major); }
    else { minor += 1; labels[item.id] = `${major}.${minor}`; }
  });
  return labels;
}
/** The version this one is compared with: the Base, or the last approved version before it (whole-number labels). Intermediate iterations (1.1, 1.2) are not parents. */
export function derivedFromVersion(version: ReviewVersion, versions: ReviewVersion[]): ReviewVersion | undefined {
  const siblings = versions.filter((item) => item.forecastId === version.forecastId);
  const labels = versionLabels(siblings);
  return siblings.filter((item) => item.number < version.number && !labels[item.id].includes(".")).sort((a, b) => b.number - a.number)[0];
}

export function reviewVersionBlockers(version: ReviewVersion): string[] {
  return version.changes.flatMap((change) => validateChange(change).map((error) => `${change.label}: ${error}`));
}

function requireTeamDraft(version: ReviewVersion, user: ReviewUser) {
  if (user.stage === "owner") throw new Error("The Approver reviews submitted versions. Team members save and submit iterations.");
  if (version.number === 1 && !version.changes.length) throw new Error("The Base case is preserved. Save a new iteration to make changes.");
  if (version.submitted || version.ownerDecision) throw new Error("This submitted version is preserved. Save a new iteration to continue.");
}
function requireApprover(version: ReviewVersion, user: ReviewUser) {
  const forecast = REVIEW_FORECASTS.find((item) => item.id === version.forecastId);
  if (user.stage !== "owner" || user.name !== forecast?.owner) throw new Error("Only this forecast's Approver can approve or reject submitted changes.");
  if (!version.submitted) throw new Error("The team must submit this version before Approver approval.");
  if (version.ownerDecision) throw new Error("The Approver decision on this submitted version has already been recorded.");
}
function appendAudit(version: ReviewVersion, entry: Omit<ReviewAuditEntry, "id" | "originVersion">): ReviewAuditEntry[] {
  return [...version.audit, { ...entry, id: `${version.id}:${version.audit.length}:${entry.at}`, originVersion: version.number }];
}

/**
 * The separately decidable parts of one changed parameter: one per market and stretch of periods ("Germany · 2027–2031").
 * A parameter edited for a single market and period has one part, which is simply the parameter itself.
 */
export function decisionParts(audit: ReviewAuditEntry[], change: Pick<AssumptionChange, "id" | "scalar">): { key: string; label: string }[] {
  return editGroups(audit, change.id, change.scalar).flatMap((group) => groupSegments(group, change.scalar).map((segment) => ({
    key: `${group.key}:${segment.label}`, label: `${group.countries.join(" + ")}${segment.label ? ` · ${segment.label}` : ""}`,
  })));
}
/** Where the Approver's decision on one part of a parameter is stored in `decisions`. */
export const partDecisionKey = (assumptionId: string, partKey: string) => `${assumptionId}::${partKey}`;

export function recordReviewDecision(version: ReviewVersion, assumptionId: string, status: ReviewDecision["status"], reason: string, user: ReviewUser, at: string, partKey?: string): ReviewVersion {
  requireApprover(version, user);
  const change = version.changes.find((item) => item.id === assumptionId);
  const structural = version.structural.find((item) => item.id === assumptionId);
  if (!change && !structural) throw new Error("The assumption is not part of this version.");
  if (version.decisions[assumptionId]) throw new Error("This change already has an Approver decision.");
  if (status === "Sent back" && !reason.trim()) throw new Error("Add a reason before rejecting this assumption.");
  const decision: ReviewDecision = { status, reason: reason.trim(), by: user.name, at };
  const parts = change ? decisionParts(version.audit, change) : [];
  if (partKey !== undefined) {
    const part = parts.find((item) => item.key === partKey);
    if (!part) throw new Error("That market and period is not part of this change.");
    if (version.decisions[partDecisionKey(assumptionId, partKey)]) throw new Error(`${part.label} already has an Approver decision.`);
    const decisions = { ...version.decisions, [partDecisionKey(assumptionId, partKey)]: decision };
    // Once every part is decided the parameter has an overall decision: approved only if every part was.
    if (parts.every((item) => decisions[partDecisionKey(assumptionId, item.key)])) {
      const rejected = parts.filter((item) => decisions[partDecisionKey(assumptionId, item.key)].status === "Sent back");
      decisions[assumptionId] = rejected.length
        ? { status: "Sent back", reason: rejected.map((item) => `${item.label}: ${decisions[partDecisionKey(assumptionId, item.key)].reason}`).join(" · "), by: user.name, at }
        : { status: "Accepted", reason: "", by: user.name, at };
    }
    return { ...version, decisions,
      audit: appendAudit(version, { kind: "decision", assumptionId, assumption: `${change!.label} · ${part.label}`, by: user.name, at,
        reason: status === "Accepted" ? "Approver approved this market and period." : `Approver rejected this market and period: ${reason.trim()}` }) };
  }
  // A decision on the whole parameter covers every part not yet decided.
  const subject = change ? "assumption" : "structural change";
  const covered = Object.fromEntries(parts.map((item) => [partDecisionKey(assumptionId, item.key), decision]).filter(([key]) => !version.decisions[key as string]));
  return { ...version, decisions: { ...version.decisions, ...covered, [assumptionId]: decision },
    audit: appendAudit(version, { kind: "decision", assumptionId, assumption: change?.label ?? `${STRUCTURAL_LABELS[structural!.kind]}: ${structural!.subject}`, by: user.name, at,
      reason: status === "Accepted" ? `Approver approved this ${subject}.` : `Approver rejected this ${subject}: ${reason.trim()}` }) };
}

export function addReviewContribution(version: ReviewVersion, assumptionId: string, reason: string, user: ReviewUser, at: string): ReviewVersion {
  requireTeamDraft(version, user);
  const scope = SCOPE_SECTIONS.find((item) => item.id === assumptionId);
  const structural = version.structural.find((item) => item.id === assumptionId);
  const change = version.changes.find((item) => item.id === assumptionId);
  if (!change && !scope && !structural) throw new Error("Select an assumption, structural change or scope section in this version.");
  if (!reason.trim()) throw new Error("Explain the reason for this contribution.");
  return {
    ...version, savedBy: user.name, savedAt: at,
    contributions: [...version.contributions, { id: `${user.id}:${at}:${version.contributions.length}`, assumptionId, by: user.name, specialty: user.specialty, reason: reason.trim(), at }],
    audit: appendAudit(version, { kind: "contribution", assumptionId, assumption: change?.label ?? scope?.label ?? `${STRUCTURAL_LABELS[structural!.kind]}: ${structural!.subject}`, by: user.name, at, reason: reason.trim() }),
  };
}

// Input-model adapter: every edit appends an event, including repeat edits by one user.
// An actual numeric edit invalidates the output snapshot until the model recalculates it.
export function recordAssumptionChange(version: ReviewVersion, assumptionId: string, country: string, year: number, proposed: number | string, reason: string, user: ReviewUser, at: string): ReviewVersion {
  requireTeamDraft(version, user);
  if (!reason.trim()) throw new Error("A rationale is required for every assumption edit.");
  const entrant = version.structural.find((item) => (item.kind === "market-added" && item.market === country) || ((item.kind === "event-added" || item.kind === "channel-added") && item.parameterIds?.includes(assumptionId)));
  if (entrant) throw new Error(`${entrant.subject} was added in this version, so its values are set as part of adding it and cannot be modified.`);
  if (typeof proposed === "number" && !Number.isFinite(proposed)) throw new Error("The new value must be a finite number.");
  const change = version.assumptions.find((item) => item.id === assumptionId);
  const marketValues = change?.countries.find((item) => item.country === country)?.values;
  const value = marketValues?.find((item) => item.year === year) ?? (change?.scalar ? marketValues?.[0] : undefined);
  if (!change || !value) throw new Error("The assumption, country and year must exist in the loaded model.");
  if (value.proposed === proposed) throw new Error("The proposed value has not changed.");
  const assumptions = structuredClone(version.assumptions);
  const updated = assumptions.find((item) => item.id === assumptionId)!;
  const target = updated.countries.find((item) => item.country === country)!.values;
  (target.find((item) => item.year === year) ?? target[0]).proposed = proposed;
  updated.editor = user.name; updated.editedAt = at; updated.reason = reason.trim();
  if (updated.kind === "share") {
    for (const set of updated.countries.find((item) => item.country === country)!.shareSets ?? []) {
      if (set.month.endsWith(String(year))) set.values[0] = Number(proposed);
    }
  }
  const changes = assumptions.filter((item) => item.countries.some((market) => market.values.some((value) => value.base !== value.proposed)));
  return { ...version, assumptions, changes, savedBy: user.name, savedAt: at,
    audit: appendAudit(version, { kind: "assumption", assumptionId, assumption: change.label, country, year, route: change.route,
      before: value.proposed, after: proposed, cells: [{ year: value.year, before: value.proposed, after: proposed }], unit: change.unit, by: user.name, at, reason: reason.trim() }) };
}

export function submitReviewVersion(version: ReviewVersion, user: ReviewUser, at: string, reason = "Team aligned internally; submitting for Approver review."): ReviewVersion {
  requireTeamDraft(version, user);
  if (!version.changes.length && !version.structural.length) throw new Error("There are no changed assumptions to submit.");
  return { ...version, savedBy: user.name, savedAt: at, submitted: { by: user.name, at },
    audit: appendAudit(version, { kind: "submission", assumption: "Version submitted for approval", by: user.name, at, reason }) };
}

export function decideReviewVersion(version: ReviewVersion, status: "Approved" | "Rejected", reason: string, user: ReviewUser, at: string): ReviewVersion {
  requireApprover(version, user);
  if (status === "Rejected" && !reason.trim()) throw new Error("A rejection reason is required.");
  if (status === "Approved" && ![...version.changes, ...version.structural].every((change) => version.decisions[change.id]?.status === "Accepted")) throw new Error("Approve each changed assumption and structural change before approving the version.");
  return { ...version, ownerDecision: { status, reason: reason.trim(), by: user.name, at },
    audit: appendAudit(version, { kind: "decision", assumption: `Version ${status.toLowerCase()} by Approver`, by: user.name, at, reason: reason.trim() || "All changed assumptions approved." }) };
}

export function createReviewIteration(versions: ReviewVersion[], source: ReviewVersion, label: string, user: ReviewUser, at: string): ReviewVersion {
  if (user.stage === "owner") throw new Error("Team members create internal iterations.");
  if (!label.trim()) throw new Error("Give this iteration a name or short reason.");
  const number = Math.max(0, ...versions.filter((version) => version.forecastId === source.forecastId).map((version) => version.number)) + 1;
  const next: ReviewVersion = { ...structuredClone(source), id: `${source.forecastId}:v${number}`, number, label: label.trim(),
    savedBy: user.name, savedAt: at, basedOn: source.id, submitted: undefined, ownerDecision: undefined, decisions: {} };
  const labels = versionLabels([...versions, next]);
  next.audit = appendAudit(next, { kind: "version", assumption: `Version ${labels[next.id]} saved from Version ${labels[source.id]}`, by: user.name, at, reason: label.trim() });
  return next;
}

function alignInputModule(change: AssumptionChange): AssumptionChange {
  const legacyGroup = String(change.group);
  // Earlier groups followed the input-sheet headings; Review now uses the Forecast page section names.
  const group: ReviewGroup = change.kind === "sku-split" && legacyGroup === "Dosing" ? "Penetration"
    : ["Epidemiology", "Testing", "Compliance and discontinuation", "Dosing", "Market estimation"].includes(legacyGroup) ? "Baseline market"
    : ["Treatment and shares", "Demand estimation"].includes(legacyGroup) ? "Penetration"
    : legacyGroup === "Market segmentation" ? "Channel split"
    : legacyGroup === "Launch details" ? "Launch"
    : ["Price and gross-to-net", "Price inputs"].includes(legacyGroup) ? "Gross-to-net inputs" : change.group;
  return group === change.group ? change : { ...change, group };
}

export function migrateReviewVersion(input: ReviewVersion): ReviewVersion {
  let version: ReviewVersion = { ...input, structural: Array.isArray(input.structural) ? input.structural : [] };
  // Retired fields from earlier saved data (output snapshots are no longer part of Review).
  for (const key of ["outcomes", "outcomeModel", "demoContributorsVersion"]) Reflect.deleteProperty(version, key);
  // Align older browser-saved iterations without rewriting values, reasons or audit events.
  version = { ...version, changes: version.changes.map(alignInputModule),
    ...(version.assumptions ? { assumptions: version.assumptions.map(alignInputModule) } : {}) };
  const serialized = JSON.stringify(version);
  if (serialized.includes("\u00c2\u00b7")) version = JSON.parse(serialized.replaceAll("\u00c2\u00b7", "\u00b7"));
  if (version.workflowSchema === 3) return version;
  // Preserve saved iterations and previous team decisions as history, not Approver approvals.
  const audit = changeAudit(version.changes, version.number, version.savedAt);
  for (const item of version.contributions) audit.push({ id: item.id, kind: "contribution", assumptionId: item.assumptionId,
    assumption: version.changes.find((change) => change.id === item.assumptionId)?.label ?? item.assumptionId,
    by: item.by, at: item.at, reason: item.reason, originVersion: version.number });
  for (const [id, decision] of Object.entries(version.decisions)) audit.push({ id: `legacy:${id}`, kind: "legacy-review", assumptionId: id,
    assumption: version.changes.find((change) => change.id === id)?.label ?? id, by: decision.by ?? "Previous reviewer",
    at: decision.at, reason: `Previous team review: ${decision.status}. ${decision.reason}`, originVersion: version.number });
  const migrated: ReviewVersion = { ...version, workflowSchema: 3, assumptions: loadedModel(version.forecastId, version.changes), audit, decisions: {} };
  Reflect.deleteProperty(migrated, "countryReview");
  Reflect.deleteProperty(migrated, "regionReview");
  return migrated;
}

export function latestVersionActivity(version: ReviewVersion): ReviewCompletion {
  return [{ by: version.savedBy, at: version.savedAt }, ...version.audit.map(({ by, at }) => ({ by, at })), ...version.structural.map(({ by, at }) => ({ by, at }))]
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];
}

export function getChangedCountries(change: AssumptionChange, scope = "All countries"): CountryChange[] {
  return change.countries.filter((item) => (scope === "All countries" || item.country === scope) && item.values.some((value) => value.base !== value.proposed));
}

// ---------- Edit history: the latest edit is the current value ----------
export type TableCell = { year: number; base: number | string; current: number | string; edits: number; lastBy?: string; lastAt?: string };
export type TableRowView = { country: string; isNew: boolean; cells: TableCell[] };

/** Chronological edit events for one input table; ties keep the order in which they were recorded. */
export function assumptionEvents(audit: ReviewAuditEntry[], assumptionId: string): ReviewAuditEntry[] {
  return audit.map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => entry.kind === "assumption" && entry.assumptionId === assumptionId)
    .sort((a, b) => Date.parse(a.entry.at) - Date.parse(b.entry.at) || a.index - b.index)
    .map(({ entry }) => entry);
}
function eventCells(entry: ReviewAuditEntry) {
  return entry.cells ?? (entry.year !== undefined && entry.after !== undefined ? [{ year: entry.year, before: entry.before ?? "", after: entry.after }] : []);
}
/**
 * Derives each table's working values from the loaded Base values by replaying every edit event oldest first.
 * Nothing is merged or discarded: earlier events stay in the audit trail and the latest edit wins for the cell.
 */
export function replayTable(change: AssumptionChange, audit: ReviewAuditEntry[], newMarkets: string[] = []): TableRowView[] {
  const events = assumptionEvents(audit, change.id);
  return change.countries.map((country) => {
    const cells: TableCell[] = country.values.map((value) => ({ year: value.year, base: value.base, current: value.base, edits: 0 }));
    for (const event of events.filter((item) => item.country === country.country)) {
      for (const cell of eventCells(event)) {
        const target = cells.find((item) => item.year === cell.year) ?? (change.scalar ? cells[0] : undefined);
        if (target) { target.current = cell.after; target.edits += 1; target.lastBy = event.by; target.lastAt = event.at; }
      }
    }
    return { country: country.country, isNew: newMarkets.includes(country.country), cells };
  });
}
/** One edit made to several markets at once is stored as one event per market; this shows it once with every market it applied to. */
export function batchEvents(events: ReviewAuditEntry[]): { event: ReviewAuditEntry; countries: string[] }[] {
  const batches: { key: string; event: ReviewAuditEntry; countries: string[] }[] = [];
  for (const event of events) {
    const key = [event.assumptionId, event.by, event.at, event.reason, JSON.stringify(event.cells?.map((cell) => [cell.year, cell.before, cell.after]) ?? [event.year, event.before, event.after])].join("|");
    const hit = batches.find((batch) => batch.key === key);
    if (hit) hit.countries.push(event.country ?? ""); else batches.push({ key, event, countries: [event.country ?? ""] });
  }
  return batches.map(({ event, countries }) => ({ event, countries }));
}
/**
 * How many events the Activity log shows for a version, by kind. An edit made to several markets at once counts once,
 * so `inputs` is also the number of edits the Changes tab reports.
 */
export function activitySummary(version: ReviewVersion) {
  const inputs = batchEvents(version.audit.filter((entry) => entry.kind === "assumption")).length;
  const notes = version.audit.filter((entry) => entry.kind === "contribution").length;
  const workflow = version.audit.filter((entry) => !["assumption", "contribution"].includes(entry.kind)).length;
  const structural = version.structural.length;
  return { inputs, structural, notes, workflow, total: inputs + structural + notes + workflow };
}

const MONTH_FORMAT = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
/** Compact value text: the unit sits in the parameter title, except percentages. Dates show month and year. */
export function formatCell(value: number | string, unit: string) {
  if (typeof value === "string") return unit === "date" && Number.isFinite(Date.parse(value)) ? MONTH_FORMAT.format(new Date(value)) : value;
  return `${Number(value.toFixed(2)).toLocaleString("en-US")}${unit === "%" ? "%" : ""}`;
}

export type StructuralValues = { heading: string; period: string; sections: { section: string; items: { label: string; value: string }[] }[]; count: number };
/**
 * A value over the forecast years, written once. The panel heading gives the forecast years, so a value that holds for all of them is
 * just the value ("20%"); otherwise the years are spelled out: "4% in 2027–2031", "18% in 2026, 16% in 2027–2031",
 * or "6% → 15% → 24% (2027–2029)" for a curve. Historical periods are left out.
 */
function describeValues(values: ReviewValue[], unit: string, scalar: boolean, pick: "base" | "proposed") {
  const runs: { from: number; to: number; text: string }[] = [];
  const years = scalar ? values.slice(0, 1) : values.filter((entry) => entry.year > LAST_ACTUAL_PERIOD);
  for (const item of years) {
    const plain = formatCell(item[pick], unit);
    // Percentages carry their sign; other numbers get their unit (13.4 m, 1,180 USD/unit).
    const text = typeof item[pick] === "number" && !["%", "text", "date"].includes(unit) ? `${plain} ${unit}` : plain;
    const last = runs.at(-1);
    if (last && last.text === text) last.to = item.year; else runs.push({ from: item.year, to: item.year, text });
  }
  if (scalar || !runs.length) return runs[0]?.text ?? "";
  const range = (run: { from: number; to: number }) => run.from === run.to ? String(run.from) : `${run.from}–${run.to}`;
  const horizon = { from: years[0].year, to: years.at(-1)!.year };
  // A leading zero means "not started yet": only the years it applies to are shown.
  const started = ["0", "0%"].includes(runs[0].text) && runs.length > 1 ? runs.slice(1) : runs;
  if (started.length === 1) return started[0].from === horizon.from && started[0].to === horizon.to ? started[0].text : `${started[0].text} in ${range(started[0])}`;
  if (started.length === 2) return started.map((run) => `${run.text} in ${range(run)}`).join(", ");
  return `${started.map((run) => run.text).join(" → ")} (${range({ from: started[0].from, to: started.at(-1)!.to })})`;
}

/**
 * The values a structural addition brings (a market's starting values, an event's year and impact, a channel's shares), or the
 * values a removal takes away as they were in the parent version. Without this an added item has nothing to compare with.
 */
export function structuralValues(change: StructuralChange, current: AssumptionChange[], base: AssumptionChange[]): StructuralValues | undefined {
  const removed = structuralNature(change.kind) === "removed";
  const sections = new Map<string, { label: string; value: string }[]>();
  const add = (section: string, label: string, value: string) => sections.set(section, [...(sections.get(section) ?? []), { label, value }]);
  if (change.kind === "market-added" && change.market) {
    for (const item of current) {
      const country = item.countries.find((entry) => entry.country === change.market);
      if (country) add(item.group, item.label.replace(/ \([^)]*\)$/, ""), describeValues(country.values, item.unit, !!item.scalar, "proposed"));
    }
  } else if (change.parameterIds?.length) {
    for (const id of change.parameterIds) {
      const item = (removed ? base : current).find((entry) => entry.id === id);
      if (!item) continue;
      const label = (item.label.includes(" · ") ? item.label.split(" · ").at(-1)! : item.label).replace(/ \([^)]*\)$/, "");
      const described = item.countries.map((country) => ({ country: country.country, text: describeValues(country.values, item.unit, !!item.scalar, removed ? "base" : "proposed") }));
      if (described.every((entry) => entry.text === described[0].text)) add(item.group, described.length > 1 ? `${label} (every market)` : label, described[0].text);
      else for (const entry of described) add(item.group, `${label} · ${entry.country}`, entry.text);
    }
  }
  const list = [...sections].map(([section, items]) => ({ section, items }));
  const count = list.reduce((total, entry) => total + entry.items.length, 0);
  return count ? { heading: removed ? "Values it removes (parent version)" : "Values it adds", period: `forecast years ${LAST_ACTUAL_PERIOD + 1}–${LAST_PERIOD}`, sections: list, count } : undefined;
}

export type EditGroup = { key: string; countries: string[]; period: string; years: Set<number>; edits: { event: ReviewAuditEntry; countries: string[] }[] };
/** "2027–2028, 2031" for a set of periods; empty for single-value parameters. */
export function yearsLabel(years: number[]): string {
  const sorted = [...new Set(years)].filter((year) => year > 0).sort((a, b) => a - b);
  const runs: string[] = [];
  for (let index = 0; index < sorted.length; index++) {
    let end = index;
    while (sorted[end + 1] === sorted[end] + 1) end++;
    runs.push(end === index ? String(sorted[index]) : `${sorted[index]}–${sorted[end]}`);
    index = end;
  }
  return runs.join(", ");
}
const editYears = (event: ReviewAuditEntry, scalar: boolean) => scalar ? [0] : eventCells(event).map((cell) => cell.year);
/**
 * Edits grouped by what they touched: the same market(s) and overlapping periods. Each group is its own sequence, so
 * "Germany 2027" reads 20% to 22% to 23% to 24% without France edits in between, and an edit to 2029–2031 made on top of an
 * earlier 2027–2031 edit joins that edit's group.
 */
export function editGroups(audit: ReviewAuditEntry[], assumptionId: string, scalar = false): EditGroup[] {
  const groups: EditGroup[] = [];
  for (const batch of batchEvents(assumptionEvents(audit, assumptionId))) {
    const years = editYears(batch.event, scalar);
    const markets = [...batch.countries].sort().join("+");
    const hit = groups.find((group) => group.key.startsWith(`${markets}#`) && years.some((year) => group.years.has(year)));
    if (hit) { hit.edits.push(batch); years.forEach((year) => hit.years.add(year)); }
    else groups.push({ key: `${markets}#${groups.length}`, countries: batch.countries, period: "", years: new Set(years), edits: [batch] });
  }
  for (const group of groups) group.period = scalar ? "" : yearsLabel([...group.years]);
  return groups;
}

export type GroupSegment = { label: string; years: number[]; path: (number | string)[]; edits: number[] };
/** Stretches of periods that went through the same values, e.g. 2027–2028: 1.6 to 1.7, and 2029–2031: 1.6 to 1.7 to 1.9. */
export function groupSegments(group: EditGroup, scalar = false): GroupSegment[] {
  const perYear = [...group.years].sort((a, b) => a - b).map((year) => {
    const path: (number | string)[] = [];
    const edits: number[] = [];
    group.edits.forEach(({ event }, index) => {
      const cell = eventCells(event).find((item) => scalar || item.year === year);
      if (!cell) return;
      if (!path.length) path.push(cell.before);
      path.push(cell.after);
      edits.push(index + 1);
    });
    return { year, path, edits };
  });
  const segments: { years: number[]; path: (number | string)[]; edits: number[] }[] = [];
  for (const item of perYear) {
    const last = segments.at(-1);
    if (last && last.years.at(-1) === item.year - 1 && JSON.stringify([last.path, last.edits]) === JSON.stringify([item.path, item.edits])) last.years.push(item.year);
    else segments.push({ years: [item.year], path: item.path, edits: item.edits });
  }
  return segments.map((segment) => ({ label: scalar ? "" : yearsLabel(segment.years), years: segment.years, path: segment.path, edits: segment.edits }));
}

export type EditPosition = {
  position: number; total: number;
  /** Still holds the current value for at least one period. */
  current: boolean;
  /** The first later edit that overwrote some or all of this one. */
  replacedBy?: number;
  /** A later edit overwrote only some periods: which still hold this edit's value and which were replaced. */
  partial?: { holds: string; replaced: string };
};
/** Place of each edit within its group (1 = oldest), and whether, and for which periods, it still holds the current value. */
export function editSequence(audit: ReviewAuditEntry[], assumptionId: string, scalar = false): Map<string, EditPosition> {
  const sequence = new Map<string, EditPosition>();
  for (const group of editGroups(audit, assumptionId, scalar)) {
    group.edits.forEach(({ event }, index) => {
      const mine = editYears(event, scalar);
      const later = group.edits.slice(index + 1).map((batch) => new Set(editYears(batch.event, scalar)));
      const lost = mine.filter((year) => later.some((years) => years.has(year)));
      const holds = mine.filter((year) => !later.some((years) => years.has(year)));
      const replacer = later.findIndex((years) => mine.some((year) => years.has(year)));
      sequence.set(event.id, {
        position: index + 1, total: group.edits.length, current: holds.length > 0, replacedBy: replacer < 0 ? undefined : index + 2 + replacer,
        partial: holds.length > 0 && lost.length > 0 ? { holds: yearsLabel(holds), replaced: yearsLabel(lost) } : undefined,
      });
    });
  }
  return sequence;
}

export function periodLabel(entry: ReviewAuditEntry) {
  return entry.year === undefined ? "" : entry.yearTo && entry.yearTo !== entry.year ? `${entry.year}–${entry.yearTo}` : String(entry.year);
}

/** The forecast's scope for one version: the loaded scope with that version's structural changes applied. */
export function versionScope(forecastId: string, version: ReviewVersion): ReviewScope | undefined {
  const scope = REVIEW_FORECASTS.find((item) => item.id === forecastId)?.scope;
  if (!scope) return undefined;
  const next: ReviewScope = { ...scope, markets: applyScopeChanges(scope.markets, version.structural) };
  // Setup changes carry the new value as "After" (a stage reads "After L-3 (within three years of launch)").
  for (const change of [...version.structural].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) {
    const value = change.after.split(" (")[0];
    if (change.kind === "program-stage-changed") next.programStage = value;
    if (change.kind === "category-changed") next.category = value;
    if (change.kind === "horizon-changed") next.horizon = change.after;
    if (change.kind === "methodology-changed") next.methodology = change.after;
    if (change.kind === "pricing-method-changed") next.pricingMethodology = change.after;
    if (change.kind === "scenarios-changed") next.scenarios = change.after.split(", ");
  }
  return next;
}

/** Input-model adapter for scope and structural edits. Every change appends a record with its rationale. */
export function recordStructuralChange(version: ReviewVersion, input: Omit<StructuralChange, "id" | "by" | "at">, user: ReviewUser, at: string): ReviewVersion {
  requireTeamDraft(version, user);
  if (!input.reason.trim()) throw new Error("A rationale is required for every structural change.");
  const change: StructuralChange = { ...input, reason: input.reason.trim(), id: `${version.id}:structure:${version.structural.length}`, by: user.name, at };
  return { ...version, savedBy: user.name, savedAt: at, structural: [...version.structural, change] };
}
