// ponytail: country -> ISO currency, by name. Extend as markets are added; unknown markets show USD.
const BY_COUNTRY: Record<string, string> = { Canada: "CAD", "United States": "USD", US: "USD", UK: "GBP", "United Kingdom": "GBP", Germany: "EUR", France: "EUR", Italy: "EUR", Spain: "EUR" };

/** Currency of the forecast country (first one if several are chosen). */
export const currencyFor = (geography: string) => BY_COUNTRY[geography.split(/,|\+/)[0].trim()] ?? "USD";
