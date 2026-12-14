// Static mock data for the dashboard KPI + Portfolio section. Figures are illustrative only.
// KPI definitions are not finalised: swap KPI_CONFIG / ROWS / FILTERS for real data later.

export type Scope = "portfolio" | "country" | "region";
export type Metric = "market" | "patients" | "volume" | "sales";

export const SCOPES: { id: Scope; label: string; noun: string }[] = [
  { id: "portfolio", label: "Portfolio", noun: "portfolio" },
  { id: "country", label: "Country", noun: "country" },
  { id: "region", label: "Region", noun: "region" },
];

/** Add, remove or rename KPIs here; the tiles render from this list. */
export const KPI_CONFIG: { key: Metric; label: string; unit: string; note: string }[] = [
  { key: "market", label: "Market", unit: "$m", note: "Addressable market" },
  { key: "patients", label: "Patients", unit: "k", note: "Treated patients" },
  { key: "volume", label: "Volume", unit: "k units", note: "Units" },
  { key: "sales", label: "Sales", unit: "$m", note: "Net sales, base case" },
];

type Base = Record<Metric, number>;
export type Row = { id: string; name: string; sub: string } & Base;

export const ROWS: Record<Scope, Row[]> = {
  portfolio: [
    { id: "biosimilar", name: "Biosimilar", sub: "3 products", market: 4120, patients: 612, volume: 5480, sales: 1318 },
    { id: "generic", name: "Generic", sub: "2 products", market: 2260, patients: 388, volume: 9140, sales: 236 },
    { id: "glp", name: "GLP", sub: "1 product", market: 1840, patients: 274, volume: 3920, sales: 296 },
    { id: "anti", name: "Anti-infective", sub: "1 product", market: 620, patients: 141, volume: 2860, sales: 52 },
  ],
  country: [
    { id: "de", name: "Germany", sub: "EU5", market: 1980, patients: 302, volume: 4210, sales: 500 },
    { id: "fr", name: "France", sub: "EU5", market: 1640, patients: 251, volume: 3560, sales: 400 },
    { id: "uk", name: "United Kingdom", sub: "EU5", market: 1410, patients: 214, volume: 3020, sales: 340 },
    { id: "it", name: "Italy", sub: "EU5", market: 1150, patients: 188, volume: 2710, sales: 260 },
    { id: "es", name: "Spain", sub: "EU5", market: 960, patients: 160, volume: 2340, sales: 210 },
    { id: "ca", name: "Canada", sub: "North America", market: 700, patients: 120, volume: 1590, sales: 92 },
    { id: "other", name: "Other countries", sub: "Rest of world", market: 1000, patients: 180, volume: 3970, sales: 100 },
  ],
  region: [
    { id: "eu5", name: "EU5", sub: "5 countries", market: 3920, patients: 598, volume: 8420, sales: 1121 },
    { id: "roe", name: "Rest of Europe", sub: "14 countries", market: 2480, patients: 411, volume: 5930, sales: 392 },
    { id: "na", name: "North America", sub: "2 countries", market: 1560, patients: 232, volume: 3410, sales: 268 },
    { id: "row", name: "Rest of World", sub: "9 countries", market: 880, patients: 174, volume: 3640, sales: 121 },
  ],
};

export type Option = { id: string; label: string; share: number };

export const YEARS = [2026, 2027, 2028, 2029, 2030, 2031] as const;
export const DEFAULT_YEAR = 2031;
/** Mock ramp: each year as a fraction of the 2031 figures. */
const YEAR_FACTOR: Record<number, number> = { 2026: 0.42, 2027: 0.55, 2028: 0.68, 2029: 0.8, 2030: 0.91, 2031: 1 };

export const SKU_OPTIONS: Option[] = [
  { id: "all", label: "All selling units", share: 1 },
  { id: "sku1", label: "Selling unit 1", share: 0.58 },
  { id: "sku2", label: "Selling unit 2", share: 0.42 },
];

/** Multi-select; none selected = all channels. Mock share of the selected channels is their sum, capped at 1. */
export const CHANNEL_OPTIONS: Option[] = [
  { id: "retail", label: "Retail", share: 0.3 },
  { id: "hospital", label: "Hospital", share: 0.7 },
  { id: "public", label: "Public", share: 0.55 },
  { id: "private", label: "Private", share: 0.45 },
  { id: "medicare", label: "Medicare", share: 0.25 },
  { id: "medicaid", label: "Medicaid", share: 0.2 },
  { id: "tender", label: "Tender", share: 0.7 },
  { id: "non-tender", label: "Non-tender", share: 0.3 },
];

export type Selection = { sku: string; channels: string[] };
export const DEFAULT_SELECTION: Selection = { sku: "all", channels: [] };

export function getRows(scope: Scope, sel: Selection, year: number): Row[] {
  const sku = SKU_OPTIONS.find((o) => o.id === sel.sku)?.share ?? 1;
  const ch = sel.channels.length
    ? Math.min(1, CHANNEL_OPTIONS.filter((o) => sel.channels.includes(o.id)).reduce((t, o) => t + o.share, 0))
    : 1;
  const k = sku * ch * (YEAR_FACTOR[year] ?? 1);
  return ROWS[scope].map((r) => ({
    ...r,
    market: r.market * k,
    patients: r.patients * k,
    volume: r.volume * k,
    sales: r.sales * k,
  }));
}
