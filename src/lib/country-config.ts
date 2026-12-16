/**
 * Country Configuration (CoE only): the fixed default market segments per country, so users do not repeat the setup
 * across ~400 forecasts. Pure: no React. Forecasts load these defaults on the Market & Channel step.
 *
 * ponytail: seeded here and kept in the browser. Replace SEED with the Sanity country -> channels pull when it exists.
 */
export const SEGMENT_TYPES = ["Product Type", "Payer", "Channel", "Procurement", "Molecule", "Sub-national or Provinces"] as const;
export type SegmentType = (typeof SEGMENT_TYPES)[number];

/** `defaults` are pre-selected for the country; `optional` can be added by the owner (e.g. tender). */
export type CountryConfig = { defaults: SegmentType[]; optional: SegmentType[] };
export type CountryConfigs = Record<string, CountryConfig>;

const OPTIONAL: SegmentType[] = ["Procurement", "Molecule"]; // tender is optional everywhere
const make = (defaults: SegmentType[]): CountryConfig => ({ defaults, optional: OPTIONAL });
const EUROPE = make(["Product Type"]); // retail / hospital

export const SEED: CountryConfigs = {
  US: make(["Payer"]),
  Canada: make(["Sub-national or Provinces"]), // province
  Germany: make(["Channel"]),
  UK: EUROPE, France: EUROPE, Spain: EUROPE, Italy: EUROPE,
};
export const FALLBACK: CountryConfig = EUROPE;

const ALIASES: Record<string, string> = { "United States": "US", USA: "US", "United Kingdom": "UK" };
export const configFor = (all: CountryConfigs, country: string): CountryConfig => all[ALIASES[country] ?? country] ?? FALLBACK;

/** For one forecast's countries: the types pre-selected (union of defaults) and the types offered (defaults + optional). */
export function typesFor(all: CountryConfigs, countries: string[]): { defaults: SegmentType[]; available: SegmentType[] } {
  const cfgs = (countries.length ? countries : [""]).map((c) => configFor(all, c));
  const pick = (get: (c: CountryConfig) => SegmentType[]) => SEGMENT_TYPES.filter((t) => cfgs.some((c) => get(c).includes(t)));
  return { defaults: pick((c) => c.defaults), available: [...SEGMENT_TYPES] } // every type is offered; the country's defaults are pre-selected;
}
