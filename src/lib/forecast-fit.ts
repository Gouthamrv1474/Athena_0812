/**
 * Backtests baseline techniques on the history so the best fit can be picked automatically.
 * Pure: no React. Holdout = the last HOLDOUT months; MAPE ranks, RMSE breaks ties.
 *
 * ponytail: only linear, exponential smoothing, SMA and Holt-Winters are really fitted here. ARIMA / SARIMA and the
 * Canada-only models are mock curves in the screen, so they are not ranked (shown under "Show all"). Add them to
 * FORECASTERS when the real models exist.
 */
export type Ranked = "linear" | "exp" | "sma" | "holt";
export type Fit = { key: Ranked; mape: number; rmse: number };
export type Skipped = { key: Ranked; reason: string };

export const HOLDOUT = 3;
export const SEASON = 12;

type Forecaster = (history: number[], h: number) => number[];

const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;

const linear: Forecaster = (y, h) => {
  const n = y.length, tm = (n - 1) / 2, ym = mean(y);
  const slope = y.reduce((s, v, t) => s + (t - tm) * (v - ym), 0) / y.reduce((s, _, t) => s + (t - tm) ** 2, 0);
  return Array.from({ length: h }, (_, k) => ym + slope * (n + k - tm));
};

/** Simple exponential smoothing: a flat forecast at the smoothed level. */
const exp: Forecaster = (y, h) => {
  let level = y[0];
  for (const v of y) level = 0.5 * v + 0.5 * level;
  return Array(h).fill(level);
};

const sma: Forecaster = (y, h) => Array(h).fill(mean(y.slice(-3)));

/** Additive Holt-Winters, season length 12. Needs two full seasons to start. */
const holt: Forecaster = (y, h) => {
  const [a, b, g] = [0.3, 0.1, 0.3];
  let level = mean(y.slice(0, SEASON));
  let trend = (mean(y.slice(SEASON, 2 * SEASON)) - level) / SEASON;
  const s = y.slice(0, SEASON).map((v) => v - level);
  for (let t = SEASON; t < y.length; t++) {
    const prev = level;
    level = a * (y[t] - s[t % SEASON]) + (1 - a) * (level + trend);
    trend = b * (level - prev) + (1 - b) * trend;
    s[t % SEASON] = g * (y[t] - level) + (1 - g) * s[t % SEASON];
  }
  return Array.from({ length: h }, (_, k) => level + (k + 1) * trend + s[(y.length + k) % SEASON]);
};

const FORECASTERS: Record<Ranked, Forecaster> = { linear, exp, sma, holt };

/** Needs at least this much history before the holdout is cut off. */
const MIN_TRAIN: Record<Ranked, number> = { linear: 3, exp: 3, sma: 3, holt: 2 * SEASON };

/** Rank the techniques by backtest error. Holt-Winters only runs for seasonal product types with enough history. */
export function rankTechniques(history: number[], seasonal: boolean): { ranked: Fit[]; skipped: Skipped[] } {
  const train = history.slice(0, -HOLDOUT), actual = history.slice(-HOLDOUT);
  const ranked: Fit[] = [], skipped: Skipped[] = [];
  for (const key of Object.keys(FORECASTERS) as Ranked[]) {
    if (key === "holt" && !seasonal) { skipped.push({ key, reason: "Not a seasonal product type." }); continue; }
    if (train.length < MIN_TRAIN[key]) { skipped.push({ key, reason: `Needs ${MIN_TRAIN[key] + HOLDOUT} months of history; ${history.length} loaded.` }); continue; }
    const f = FORECASTERS[key](train, HOLDOUT);
    const mape = (100 * mean(actual.map((v, i) => Math.abs((v - f[i]) / (v || 1))))) ;
    const rmse = Math.sqrt(mean(actual.map((v, i) => (v - f[i]) ** 2)));
    ranked.push({ key, mape, rmse });
  }
  ranked.sort((x, y) => x.mape - y.mape || x.rmse - y.rmse);
  return { ranked, skipped };
}
