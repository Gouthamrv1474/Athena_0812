// Progressive granularity: how a summary value relates to the detail beneath it.
// Detail is the source of truth. A summary is always derived from its detail, so collapsing, expanding and
// reconciling never lose or invent a value. Editing a summary spreads the change over its detail.

/** `sum` for volumes and money; `avg` for rates, doses and durations (weighted when weights are given). */
export type Agg = "sum" | "avg";

const clean = (n: number) => Math.round(n * 1e6) / 1e6;

export function aggregate(values: number[], kind: Agg, weights?: number[]): number {
  if (values.length === 0) return 0;
  if (kind === "sum") return clean(values.reduce((s, v) => s + v, 0));
  const w = weights ?? values.map(() => 1);
  const total = w.reduce((s, x) => s + x, 0);
  return total === 0 ? 0 : clean(values.reduce((s, v, i) => s + v * w[i], 0) / total);
}

/**
 * New detail values after the user sets the summary to `target`.
 * Detail keeps its shape: every value is scaled by the same factor. When the detail is all zero there is no shape
 * to keep, so a sum is spread by `weights` (or evenly) and an average is repeated on every row.
 */
export function spread(current: number[], target: number, kind: Agg, weights?: number[]): number[] {
  const now = aggregate(current, kind, weights);
  if (now !== 0) return current.map((v) => clean((v * target) / now));
  if (kind === "avg") return current.map(() => target);
  const w = weights ?? current.map(() => 1);
  const total = w.reduce((s, x) => s + x, 0) || 1;
  return current.map((_, i) => clean((target * w[i]) / total));
}

/** Whether a summary agrees with its detail, within a tolerance that covers display rounding. */
export function reconciles(summary: number, detail: number[], kind: Agg, weights?: number[], tolerance = 0.05) {
  const diff = clean(summary - aggregate(detail, kind, weights));
  return { ok: Math.abs(diff) <= tolerance, diff };
}

/** Shares that spread a total across rows must add to 100%. */
export function sharesAddUp(weights: number[], tolerance = 0.0005) {
  const sum = clean(weights.reduce((s, w) => s + w, 0));
  return { ok: Math.abs(sum - 1) <= tolerance, sum };
}

// ---------- Time ----------

export type PeriodNode = { key: string; label: string; level: "year" | "quarter" | "month"; months: number[]; children: PeriodNode[] };

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * Years, quarters and months for `count` consecutive months from `startMonth` (0 = January) of `startYear`.
 * Years and quarters are calendar ones, so a window that starts in June opens with a part year.
 * `months` holds month indexes counted from the first month of the window.
 */
export function buildPeriods(count: number, startYear = 2026, startMonth = 0): PeriodNode[] {
  const years: PeriodNode[] = [];
  for (let i = 0; i < count; i++) {
    const cal = startMonth + i;
    const year = startYear + Math.floor(cal / 12);
    const mi = cal % 12;
    const q = Math.floor(mi / 3) + 1;
    let y = years.find((n) => n.key === String(year));
    if (!y) years.push((y = { key: String(year), label: String(year), level: "year", months: [], children: [] }));
    let qn = y.children.find((n) => n.key === `${year}-Q${q}`);
    if (!qn) y.children.push((qn = { key: `${year}-Q${q}`, label: `Q${q} ${year}`, level: "quarter", months: [], children: [] }));
    const m: PeriodNode = { key: `${year}-${mi + 1}`, label: `${MONTH_NAMES[mi]} ${year}`, level: "month", months: [i], children: [] };
    qn.children.push(m);
    qn.months.push(i);
    y.months.push(i);
  }
  return years;
}

/** Nodes shown as columns, in order: a parent's own column, then its children when it is expanded. */
export function visibleColumns(nodes: PeriodNode[], expanded: ReadonlySet<string>): PeriodNode[] {
  return nodes.flatMap((n) => [n, ...(expanded.has(n.key) ? visibleColumns(n.children, expanded) : [])]);
}

/** Keys to expand so that every column is at least `level`. */
export function expandedFor(nodes: PeriodNode[], level: "year" | "quarter" | "month"): Set<string> {
  const out = new Set<string>();
  const walk = (list: PeriodNode[]) => list.forEach((n) => {
    if (n.children.length && (level === "month" || (level === "quarter" && n.level === "year"))) out.add(n.key);
    walk(n.children);
  });
  if (level !== "year") walk(nodes);
  return out;
}
