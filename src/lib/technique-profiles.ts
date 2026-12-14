/** Product types and whether their demand is seasonal (decides if Holt-Winters is shortlisted). */
// TODO: confirm with the Sandoz users which product types are seasonal; no product-type field exists in Setup yet.
export const PRODUCT_TYPES = [
  { id: "Generic", seasonal: false },
  { id: "Biosimilar", seasonal: false },
  { id: "Anti-infective", seasonal: true },
] as const;
export const isSeasonal = (type: string) => PRODUCT_TYPES.find((t) => t.id === type)?.seasonal ?? false;
/** How many ranked techniques make the shortlist (CAGR and Custom are always added). */
export const SHORTLIST_SIZE = 3;
