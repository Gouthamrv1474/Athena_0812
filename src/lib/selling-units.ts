/** Selling units and their split of the Sandoz volume. Pure: no React, so node tests can import it. */
export const SELLING_UNITS = [
  { n: "Selling unit 1", d: "10mg Oral" },
  { n: "Selling unit 2", d: "25mg Vial" },
  { n: "Selling unit 3", d: "50mg Prefilled" },
  { n: "Selling unit 4", d: "100mg Infusion" },
];

/** Split % per selling unit, in SELLING_UNITS order. Applied to the Sandoz volume (after segment volume); no pack level. */
export const DEFAULT_SPLIT = [40, 30, 20, 10];

const sum = (pcts: number[]) => Math.round(pcts.reduce((a, b) => a + b, 0) * 100) / 100;

/** Empty string when the split is valid; otherwise the message to show. Must total exactly 100 %. */
export function splitError(pcts: number[]): string {
  if (pcts.some((p) => !Number.isFinite(p) || p < 0 || p > 100)) return "Each split must be 0 to 100 %.";
  const total = sum(pcts);
  return total === 100 ? "" : `Splits total ${total} %; they must total 100 %.`;
}

export const splitWeights = (pcts: number[]) => pcts.map((p) => p / 100);
