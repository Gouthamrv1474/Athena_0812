"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { forecastMonths, MonthRangeChip, useVisibleMonths } from "./month-range";
import { spread } from "@/lib/granularity";
import { parseSeries } from "@/lib/forecast-rules";
import { rankTechniques } from "@/lib/forecast-fit";
import { isSeasonal, PRODUCT_TYPES, SHORTLIST_SIZE } from "@/lib/technique-profiles";
import { MethodSourceFields } from "../method-source";
import { ReadOnlyContext, WorkspacePage } from "../chrome";
import { type EpiPop, epiSetup, publishEdits, saveEpiSetup, setFieldEdit, useFieldValue } from "@/lib/edit-store";
import { useActiveCountry, useScenario } from "../country-tabs";
import { Dialog } from "../dialog";
import { Field, SelectInput } from "../form";

import { Button, Callout, CellInput, Icon, buttonClass } from "../ui";
import { ExportButton, MatrixBar, matrixCard } from "./market-parts";
import { GranularMatrix, toGranularRows } from "./granular-matrix";

const METHODS = { epi: "Epidemiology", vol: "Volume" } as const;
type Method = keyof typeof METHODS;

const ABOUT = "Defines baseline physical packs and conversion factors essential for subsequent market tier calculations and manufacturing runs.";

// ---- Epidemiology view ----
const EPI_HEAD = [
  { label: "Diagnosis rate (Dx)", value: "90 %" },
  { label: "Treatment rate (Tx)", value: "70 %" },
];
const EPI_TAIL = [
  { label: "Treatment Category / Class Share %", value: "60 %" },
  { label: "Product Share %", value: "25 %" },
  { label: "Dosage (in mg OR units per day)", value: "300" },
  { label: "DoT (# of days)", value: "365 days" },
  { label: "Compliance (%)", value: "90 %" },
];
const FILTER_PROMPT = "Add a filter...", FILTER_STAGE = "Disease Stage/Biomarker %", FILTER_CUSTOM = "+ Others (custom)";
const POP_KINDS: EpiPop[] = ["Prevalence", "Incidence"];
const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const filterRow = (f: { id: string; label: string; value: string }) => ({ ...toGranularRows("epi-filter", [f])[0], name: `epi-filter-${f.id}` });

/** Epidemiology funnel: population, Dx, Tx, user-defined eligibility criteria (renamable; between Tx and Class Share), then shares, dose, DoT, compliance. */
function EpiMatrix() {
  const [filters, setFilters] = React.useState(epiSetup.filters);
  const [pop, setPop] = React.useState(epiSetup.pop);
  const [draft, setDraft] = React.useState("");
  const [custom, setCustom] = React.useState(false);
  const [renaming, setRenaming] = React.useState<string | null>(null);
  const [rename, setRename] = React.useState("");
  const taken = (label: string, except?: string) => filters.some((f) => f.id !== except && f.label.toLowerCase() === label.trim().toLowerCase());
  const dup = taken(draft) || (renaming !== null && taken(rename, renaming));
  const change = (next: typeof filters) => { saveEpiSetup({ filters: next }); setFilters(next); };
  const uid = (label: string) => { let id = slug(label) || "filter", n = 2; while (filters.some((f) => f.id === id)) id = `${slug(label) || "filter"}-${n++}`; return id; };
  const add = (label: string, value: string) => change([...filters, { id: uid(label), label, value }]);
  const addCustom = () => { if (draft.trim() && !dup) { add(draft.trim(), "100 %"); setDraft(""); setCustom(false); } };
  const commitRename = () => {
    if (renaming && rename.trim() && !dup) change(filters.map((f) => (f.id === renaming ? { ...f, label: rename.trim() } : f)));
    if (!dup) setRenaming(null);
  };
  const remove = (id: string) => {
    // A removed filter must stop scaling Results: publish it as untouched.
    publishEdits({ [`epi-filter-${id}`]: { values: [], base: 0 } });
    change(filters.filter((f) => f.id !== id));
  };
  const rows = React.useMemo(() => [
    ...toGranularRows("epi", [{ label: pop === "Prevalence" ? "Prevalent Population" : "Incident Population", value: "100000" }]).map((r) => ({ ...r, name: "epi-population" })),
    ...toGranularRows("epi", EPI_HEAD),
    ...filters.map(filterRow),
    ...toGranularRows("epi", EPI_TAIL),
  ], [pop, filters]);
  const stageAdded = filters.some((f) => f.id === "disease-stage-biomarker");
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 px-4 pb-3 text-xs leading-4 text-ink-700">
        <SelectInput id="epi-pop-kind" name="epi-pop-kind" aria-label="Population basis" options={POP_KINDS} value={pop}
          onChange={(e) => { const k = e.target.value as EpiPop; saveEpiSetup({ pop: k }); setPop(k); }} className="h-8 w-36 text-xs" />
        <span className="mx-1 text-ink-300" aria-hidden>|</span>
        <label htmlFor="epi-filter-pick" className="font-bold text-ink-900">Eligibility filters</label>
        {filters.map((f) => renaming === f.id ? (
          <CellInput key={f.id} name="epi-filter-rename" value={rename} autoFocus aria-label={`Rename filter ${f.label}`} aria-invalid={dup || undefined}
            onChange={(e) => setRename(e.target.value)} onBlur={commitRename}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commitRename(); } if (e.key === "Escape") setRenaming(null); }} className="h-8 w-48" />
        ) : (
          <span key={f.id} className="inline-flex items-center gap-1 rounded-fx-sm bg-brand-50 px-2 py-1 text-brand-800">
            {f.label}
            <button type="button" aria-label={`Rename filter ${f.label}`} onClick={() => { setRenaming(f.id); setRename(f.label); }} className="hover:text-brand-600">✎</button>
            <button type="button" aria-label={`Remove filter ${f.label}`} onClick={() => remove(f.id)} className="font-bold hover:text-danger-text">×</button>
          </span>
        ))}
        <SelectInput id="epi-filter-pick" name="epi-filter-pick" aria-label="Add eligibility filter" value={custom ? FILTER_CUSTOM : FILTER_PROMPT}
          options={[FILTER_PROMPT, ...(stageAdded ? [] : [FILTER_STAGE]), FILTER_CUSTOM]}
          onChange={(e) => { const v = e.target.value; if (v === FILTER_STAGE) add(FILTER_STAGE, "90 %"); setCustom(v === FILTER_CUSTOM); }} className="h-8 w-56 text-xs" />
        {custom && (
          <>
            <CellInput id="epi-filter-name" name="epi-filter-name" value={draft} placeholder="e.g. Severity %" aria-label="Custom filter name" aria-invalid={dup || undefined}
              onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustom(); } }} className="h-8 w-44" />
            <Button variant="tonal" sm onClick={addCustom} disabled={!draft.trim() || dup}>Add filter</Button>
          </>
        )}
        {dup && <span role="alert" className="text-danger-text">That filter already exists.</span>}
      </div>
      <GranularMatrix key={rows.map((r) => r.name + r.label).join("|")} caption="Epidemiology inputs by month" rows={rows} monthCount={120} calendar />
    </>
  );
}

// ---- Volume view ----
const HISTORY = 12; // first 12 months are actuals
// Mock monthly forecast per algorithm (same order and labels as the chart series).
const ALGO_VALUES: Record<string, (i: number) => number> = {
  linear: (i) => 56343 + 380 * i,
  exp: (i) => 56343 * 1.012 ** i,
  arima: () => 41583,
  sarima: () => 41583,
  sma: (i) => 48000 + 700 * Math.sin(i / 3),
  holt: (i) => 56343 * 1.012 ** i,
  // Canada only. Mock values until the real models are wired.
  regression: (i) => 52000 + 520 * i,
  cagr: (i) => 56343 * 1.06 ** (i / 12),
  timeseries: (i) => 54000 + 450 * i + 900 * Math.sin(i / 2),
  ml: (i) => 53000 + 480 * i + 600 * Math.cos(i / 4),
  gompertz: (i) => 90000 * Math.exp(-1.2 * Math.exp(-0.05 * (i + 4))), // K * exp(-b * exp(-c * t)); K is re-estimated as data arrives
  custom: (i) => 50000 + 400 * i,
};
const TEMPLATE = "data:text/csv;charset=utf-8," + encodeURIComponent("Month,Historical Market Volume" + String.fromCharCode(10) + "Jan 2026,40000" + String.fromCharCode(10) + "Feb 2026,40450"); // static until the real template exists
const fmtNum = (n: number) => Math.round(n).toLocaleString("en-US");

// ---- Chart ----
type Series = "linear" | "exp" | "arima" | "sarima" | "sma" | "holt" | "regression" | "cagr" | "timeseries" | "ml" | "gompertz" | "custom";
const CANADA_ONLY: Series[] = ["regression", "cagr", "timeseries", "ml", "gompertz", "custom"];
const SERIES: { key: Series; label: string; stroke: string; text: string; bg: string; fill: string }[] = [
  { key: "linear", label: "Linear", stroke: "stroke-chart-linear", text: "fill-chart-linear", bg: "bg-chart-linear", fill: "fill-chart-linear" },
  { key: "exp", label: "Exponential Smoothing", stroke: "stroke-chart-exp", text: "fill-chart-exp", bg: "bg-chart-exp", fill: "fill-chart-exp" },
  { key: "arima", label: "ARIMA", stroke: "stroke-chart-arima", text: "fill-chart-arima", bg: "bg-chart-arima", fill: "fill-chart-arima" },
  { key: "sarima", label: "SARIMA", stroke: "stroke-chart-sarima", text: "fill-chart-sarima", bg: "bg-chart-sarima", fill: "fill-chart-sarima" },
  { key: "sma", label: "SMA-Auto", stroke: "stroke-chart-sma", text: "fill-chart-sma", bg: "bg-chart-sma", fill: "fill-chart-sma" },
  { key: "holt", label: "Holt-Winter (Add/Mul)", stroke: "stroke-chart-holt", text: "fill-chart-holt", bg: "bg-chart-holt", fill: "fill-chart-holt" },
  { key: "regression", label: "Regression models", stroke: "stroke-chart-regression", text: "fill-chart-regression", bg: "bg-chart-regression", fill: "fill-chart-regression" },
  { key: "cagr", label: "CAGR", stroke: "stroke-chart-cagr", text: "fill-chart-cagr", bg: "bg-chart-cagr", fill: "fill-chart-cagr" },
  { key: "timeseries", label: "Time series", stroke: "stroke-chart-timeseries", text: "fill-chart-timeseries", bg: "bg-chart-timeseries", fill: "fill-chart-timeseries" },
  { key: "ml", label: "ML", stroke: "stroke-chart-ml", text: "fill-chart-ml", bg: "bg-chart-ml", fill: "fill-chart-ml" },
  { key: "gompertz", label: "Dynamic-K Gompertz Growth model", stroke: "stroke-chart-gompertz", text: "fill-chart-gompertz", bg: "bg-chart-gompertz", fill: "fill-chart-gompertz" },
  { key: "custom", label: "Custom", stroke: "stroke-chart-custom", text: "fill-chart-custom", bg: "bg-chart-custom", fill: "fill-chart-custom" },
];
const DEFAULT_ACTUALS = Array.from({ length: HISTORY }, (_, i) => 40000 + 450 * i);
const rawActual = (actuals: number[], idx: number) => (idx < HISTORY ? actuals[idx] ?? null : null);
const valueAt = (key: Series, idx: number) => (idx < HISTORY ? null : ALGO_VALUES[key](idx));
/** The Canada-only techniques are shown only on the Canada tab. Tooltip rows and legend are listed alphabetically, as in the design. */
/** The techniques on show (best fits + CAGR + Custom); null = every technique. Set by VolumeView. */
const ShortlistContext = React.createContext<Series[] | null>(null);
function useSeries(selected?: Series) {
  const canada = useActiveCountry() === "Canada";
  const readOnly = React.useContext(ReadOnlyContext); // Results: only the technique that was selected
  const shortlist = React.useContext(ShortlistContext);
  return React.useMemo(() => {
    const series = SERIES.filter((s) => (readOnly ? s.key === selected : shortlist ? shortlist.includes(s.key) : !CANADA_ONLY.includes(s.key) || canada));
    const tips = [...series].sort((a, b) => a.label.localeCompare(b.label));
    return { series, tips, legend: [{ label: "Actual", bg: "bg-chart-actual" }, ...tips] };
  }, [canada, readOnly, selected, shortlist]);
}
const CHART_TYPES = ["Line", "Area", "Bar"] as const;
const X0 = 70, X1 = 1080, Y0 = 310, YT = 20;

function Chart({ algo, setAlgo, actuals = DEFAULT_ACTUALS }: { algo: Series; setAlgo?: (a: Series) => void; actuals?: number[] }) {
  const months = useVisibleMonths();
  const { series, tips: TIPS, legend: LEGEND } = useSeries(algo);
  const actualAt = (idx: number) => rawActual(actuals, idx);
  const [type, setType] = React.useState<(typeof CHART_TYPES)[number]>("Line");
  const [hover, setHover] = React.useState<number | null>(null);
  const n = months.length;
  const all = months.flatMap((m) => [actualAt(m.idx), ...series.map((s) => valueAt(s.key, m.idx))]).filter((v): v is number => v !== null);
  const raw = Math.max(...all, 1) / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = Math.ceil(raw / mag) * mag;
  const x = (i: number) => X0 + ((X1 - X0) * (i + 0.5)) / n;
  const y = (v: number) => Y0 - ((Y0 - YT) * v) / (step * 4);
  const pts = (get: (idx: number) => number | null) =>
    months.flatMap((m, i) => { const v = get(m.idx); return v === null ? [] : [[x(i), y(v)] as const]; });
  const str = (p: readonly (readonly [number, number])[]) => p.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(" ");
  const sel = SERIES.find((s) => s.key === algo)!;
  // A forecast line starts from the last actual, so there is no gap between history and forecast.
  const lineAt = (key: Series) => (idx: number) => (idx === HISTORY - 1 ? actualAt(idx) : valueAt(key, idx));
  const selPts = pts(lineAt(algo));
  const actPts = pts(actualAt);
  const barW = Math.max(1, ((X1 - X0) / n) * 0.7);
  const labelEvery = Math.ceil(n / 8);
  const tip = hover === null ? null : months[hover];
  const tipLeft = hover === null ? 0 : x(hover) > 700 ? x(hover) - 224 : x(hover) + 10;

  return (
    <section aria-labelledby="chart-title" className="mx-4 rounded-fx-lg border border-line-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="chart-title" className="text-sm leading-5 font-bold text-ink-900">Base Line Volume Trending (Units)</h3>
        <div className="flex items-center gap-3 text-xs leading-4 font-semibold text-ink-800">
          {setAlgo && (
            <>
              <label htmlFor="f-algo">Select the Algorithm:</label>
              <select id="f-algo" value={algo} onChange={(e) => setAlgo(e.target.value as Series)} className="h-8 rounded-fx-sm border border-line-200 bg-surface-sunken px-2 text-xs font-normal text-ink-500">
                {series.map((s) => (
                  <option key={s.key} value={s.key}>{s.label}</option>
                ))}
              </select>
            </>
          )}
          <div role="group" aria-label="Chart type" className="inline-flex rounded-fx-sm bg-surface-hover p-1">
            {CHART_TYPES.map((t) => (
              <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)} className={cn("rounded-fx-sm px-2 py-1 text-xs font-normal text-ink-500", type === t && "bg-white font-semibold text-ink-900 shadow-fx-xs")}>
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>
      <svg
        viewBox="0 0 1100 360"
        role="img"
        aria-label={`${type} chart of monthly baseline volume, ${months[0].label} to ${months[n - 1].label}. Values are listed in the table above.`}
        className="mt-4 block h-auto w-full font-mono"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const i = Math.floor((((e.clientX - r.left) / r.width) * 1100 - X0) / ((X1 - X0) / n));
          setHover(i >= 0 && i < n ? i : null);
        }}
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <line x1={X0} x2={X1} y1={Y0 - 72.5 * i} y2={Y0 - 72.5 * i} strokeDasharray="3 3" className="stroke-chart-grid" />
            <text x="60" y={Y0 + 4 - 72.5 * i} textAnchor="end" className="fill-chart-axis text-xs">{(i * step).toLocaleString("en-US")}</text>
          </g>
        ))}
        {months.map((m, i) => i % labelEvery === 0 && (
          <text key={m.label} x={x(i)} y="334" textAnchor="middle" className="fill-chart-axis text-xs">{m.label}</text>
        ))}
        {type === "Area" && selPts.length > 0 && (
          <polygon points={`${str(selPts)} ${selPts[selPts.length - 1][0]},${Y0} ${selPts[0][0]},${Y0}`} className={cn(sel.fill, "opacity-20")} />
        )}
        {type === "Bar" ? (
          months.map((m, i) => {
            const v = actualAt(m.idx) ?? valueAt(algo, m.idx);
            if (v === null) return null;
            return <rect key={m.idx} x={x(i) - barW / 2} y={y(v)} width={barW} height={Y0 - y(v)} className={m.idx < HISTORY ? "fill-chart-actual" : sel.fill} />;
          })
        ) : (
          <>
            {series.map((s) => (
              <polyline key={s.key} points={str(pts(lineAt(s.key)))} fill="none" strokeWidth="2" className={cn(s.stroke, algo !== s.key && "opacity-20")} />
            ))}
            <polyline points={str(actPts)} fill="none" strokeWidth="2" className="stroke-chart-actual" />
          </>
        )}
        {tip && hover !== null && (
          <>
            <line x1={x(hover)} x2={x(hover)} y1={YT} y2={Y0} strokeDasharray="3 3" className="stroke-line-300" />
            <g transform={`translate(${tipLeft},26)`}>
              <rect width="214" height={34 + 14 * (TIPS.length + 1)} rx="6" className="fill-white stroke-line-200" />
              <text x="10" y="18" className="fill-ink-900 text-xs font-bold">{tip.label}</text>
              {[{ label: "Actual", text: "fill-chart-actual", v: actualAt(tip.idx) }, ...TIPS.map((s) => ({ label: s.label, text: s.text, v: valueAt(s.key, tip.idx) }))].map((r, i) => (
                <React.Fragment key={r.label}>
                  <text x="10" y={36 + 14 * i} className={cn(r.text, "text-[11px]")}>{r.label} :</text>
                  <text x="204" y={36 + 14 * i} textAnchor="end" className={cn(r.text, "text-[11px]")}>{r.v === null ? "–" : fmtNum(r.v)}</text>
                </React.Fragment>
              ))}
            </g>
          </>
        )}
      </svg>
      <ul aria-label="Legend" className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-2 rounded-fx-lg border border-line-200 px-4 py-2 text-[11px] text-ink-600">
        {LEGEND.map((l) => (
          <li key={l.label} className="inline-flex items-center gap-1.5">
            <span className={cn("h-0.5 w-3", l.bg)} />
            {l.label}
          </li>
        ))}
      </ul>
    </section>
  );
}

const cell = "border border-line-200 px-3 py-2";
const stickyHead = "sticky z-20 bg-surface-sunken shadow-[1px_0_0_var(--color-line-200)]";
const rowHead = "sticky left-0 z-10 bg-white text-start font-medium shadow-[1px_0_0_var(--color-line-200)]";

/** Every technique's monthly forecast (all run by default). With `setAlgo` a row can be clicked to select it (Results); without, the selected one is only highlighted. */
function AlgorithmTable({ algo, setAlgo, actuals = DEFAULT_ACTUALS }: { algo: Series; setAlgo?: (a: Series) => void; actuals?: number[] }) {
  const months = useVisibleMonths();
  const { series } = useSeries(algo);
  const box = React.useRef<HTMLDivElement>(null);
  const first = months.find((m) => m.idx >= HISTORY);
  // Scroll the table sideways (not the page) so the first forecast month sits just right of the sticky Technique column.
  const jump = () => {
    const el = box.current, th = el?.querySelector<HTMLElement>("[data-first-forecast]");
    if (el && th) el.scrollTo({ left: th.offsetLeft - 224, behavior: "smooth" });
  };
  return (
    <div>
      {first && <div className="flex justify-end px-4 pb-2"><Button variant="tonal" sm type="button" onClick={jump}>Jump to forecast</Button></div>}
    <div ref={box} className="overflow-x-auto">
      <table className="w-max min-w-full border-collapse text-xs leading-4 text-ink-800">
        <caption className="sr-only">Monthly baseline volume by technique</caption>
        <thead>
          <tr>
            <th scope="col" className={cn(cell, stickyHead, "left-0 w-56 text-start font-semibold text-ink-500")}>Technique</th>
            {months.map(({ label: m, idx }) => <th key={m} scope="col" data-first-forecast={idx === first?.idx ? "" : undefined} className={cn(cell, "min-w-24 bg-surface-sunken text-start font-semibold")}>{m}</th>)}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row" className={cn(cell, rowHead)}>Historical Market Volume</th>
            {months.map(({ label: m, idx: i }) => <td key={m} className={cn(cell, "text-center tabular-nums")}>{i < HISTORY ? fmtNum(actuals[i] ?? 0) : "–"}</td>)}
          </tr>
          {series.map((s) => {
            const label = <><span className={cn("h-0.5 w-3", s.bg)} />{s.label}</>;
            return (
              <tr key={s.key} className={cn(s.key === algo && "bg-brand-25")}>
                <th scope="row" className={cn(cell, rowHead, s.key === algo && "bg-brand-25 font-bold")}>
                  {setAlgo ? (
                    <button type="button" onClick={() => setAlgo(s.key)} aria-pressed={s.key === algo} className="inline-flex items-center gap-2 text-start">{label}</button>
                  ) : (
                    <span className="inline-flex items-center gap-2">{label}</span>
                  )}
                </th>
                {months.map(({ label: m, idx: i }) => <td key={m} className={cn(cell, "text-center tabular-nums")}>{i < HISTORY ? "–" : fmtNum(ALGO_VALUES[s.key](i))}</td>)}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
    </div>
  );
}

/** Read-only counterpart of the Volume view for Results: every algorithm's monthly forecast, then the same chart. */
export function AlgorithmResults() {
  const [algo, setAlgo] = React.useState<Series>("linear");
  return (
    <div className="flex flex-col gap-4 pb-4">
      <div className="flex flex-wrap items-center gap-2 px-4 pt-4"><MonthRangeChip /></div>
      <AlgorithmTable algo={algo} setAlgo={setAlgo} />
      <Chart algo={algo} setAlgo={setAlgo} />
    </div>
  );
}

/**
 * Historical volume input, at either level (Monthly / Yearly). A yearly total is spread over its months in proportion.
 * Data is auto-fetched from the back end when available, or pasted, or uploaded as CSV.
 * TODO: the fetch is not connected (sample values); the mock treats the first 12 months of the window as the history.
 */
function HistoricalInput({ actuals, setActuals }: { actuals: number[]; setActuals: (a: number[]) => void }) {
  const [view, setView] = React.useState<"monthly" | "yearly">("monthly");
  const [note, setNote] = React.useState("");
  const labels = forecastMonths().slice(0, HISTORY);
  // Calendar years covered by the history, each with the month indexes it holds.
  const years = labels.reduce<{ year: string; idx: number[] }[]>((acc, l, i) => {
    const year = l.slice(-4);
    const last = acc[acc.length - 1];
    if (last?.year === year) last.idx.push(i); else acc.push({ year, idx: [i] });
    return acc;
  }, []);
  const load = (raw: string) => {
    const nums = parseSeries(raw);
    if (!nums.length) return setNote("No numbers found. Use one value per month, one per line or comma separated.");
    setActuals(Array.from({ length: HISTORY }, (_, i) => nums[i] ?? actuals[i]));
    setNote(`Loaded ${Math.min(nums.length, HISTORY)} month${nums.length === 1 ? "" : "s"}${nums.length > HISTORY ? `; only the first ${HISTORY} are used` : ""}.`);
  };
  const setMonth = (i: number, v: string) => { const n = Number(v); if (v.trim() !== "" && Number.isFinite(n) && n >= 0) setActuals(actuals.map((x, j) => (j === i ? n : x))); };
  const setYear = (idx: number[], v: string) => {
    const n = Number(v);
    if (v.trim() === "" || !Number.isFinite(n) || n < 0) return;
    const next = spread(idx.map((i) => actuals[i]), n, "sum");
    setActuals(actuals.map((x, j) => (idx.includes(j) ? next[idx.indexOf(j)] : x)));
  };
  // Pasting into a cell fills it and the cells after it (Excel-style); a single value falls through to normal typing.
  const paste = (e: React.ClipboardEvent<HTMLInputElement>, from: number) => {
    const nums = parseSeries(e.clipboardData.getData("text"));
    if (nums.length < 2) return;
    e.preventDefault();
    let next = actuals;
    nums.slice(0, cols.length - from).forEach((n, k) => {
      const idx = cols[from + k].idx;
      const cur = next;
      const sp = view === "monthly" ? [n] : spread(idx.map((i) => cur[i]), n, "sum");
      next = cur.map((x, j) => (idx.includes(j) ? sp[idx.indexOf(j)] : x));
    });
    setActuals(next);
    setNote(`Pasted ${Math.min(nums.length, cols.length - from)} values from ${cols[from].label}.`);
  };
  const volumeUnit = useFieldValue("volume-definition", "SU"); // from Setup > Scope (SU / Units / kg)
  const cols = view === "monthly" ? labels.map((label, i) => ({ label, idx: [i] })) : years.map((y) => ({ label: y.year, idx: y.idx }));
  return (
    <section aria-labelledby="hist-title" className="flex flex-col gap-3 px-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="hist-title" className="text-sm leading-5 font-bold text-ink-900">Historical market volume ({volumeUnit})</h3>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Input granularity" className="inline-flex rounded-fx-sm bg-surface-hover p-1">
            {(["monthly", "yearly"] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cn("rounded-fx-sm px-3 py-1 text-xs text-ink-500", view === v && "bg-white font-semibold text-ink-900 shadow-fx-xs")}>{v === "monthly" ? "Monthly" : "Yearly"}</button>
            ))}
          </div>
          <label className={cn(buttonClass("tonal", true), "cursor-pointer")}>
            <Icon name="download" />Upload CSV
            <input type="file" accept=".csv,.txt,text/csv" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) load(await f.text()); e.target.value = ""; }} />
          </label>
          <a href={TEMPLATE} download="historical-volume-template.csv" className={buttonClass("tonal", true)}><Icon name="download" />Download template</a>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-max min-w-full border-collapse text-xs leading-4 text-ink-800">
          <caption className="sr-only">Historical market volume, {view}</caption>
          <thead>
            <tr>
              <th scope="col" className={cn(cell, stickyHead, "left-0 w-56 text-start font-semibold text-ink-500")}>Category</th>
              {cols.map((c) => <th key={c.label} scope="col" className={cn(cell, "min-w-28 bg-surface-sunken text-start font-semibold")}>{c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row" className={cn(cell, rowHead)}>Historical Market Volume</th>
              {cols.map((c, ci) => {
                const total = Math.round(c.idx.reduce((s, i) => s + actuals[i], 0));
                return (
                  <td key={`${view}-${c.label}-${total}`} className={cell}>
                    <input
                      type="number" min={0} inputMode="decimal" defaultValue={total}
                      aria-label={`Historical volume ${c.label}${view === "yearly" ? " (total)" : ""}`}
                      onPaste={(e) => paste(e, ci)}
                      onBlur={(e) => (view === "monthly" ? setMonth(c.idx[0], e.target.value) : setYear(c.idx, e.target.value))}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }}
                      className="h-[30px] w-full min-w-20 rounded-fx-sm border border-warning-border bg-warning-bg px-2 text-center text-xs tabular-nums"
                    />
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-[11px] leading-4 text-ink-500" role="status">{note || "Fetched from the back end when available (not connected: sample values). Edit here, paste, or upload a CSV."}</p>
    </section>
  );
}

/** The technique taken forward goes below the chart and table. */
function TechniqueSelector({ algo, setAlgo, auto, fitNote, overridden }: { algo: Series; setAlgo: (a: Series) => void; auto: Series; fitNote: string; overridden: boolean }) {
  const { series } = useSeries();
  if (React.useContext(ReadOnlyContext)) return null;
  return (
    <div className="mx-4 flex flex-col gap-1.5 rounded-fx-lg border border-brand-border bg-brand-50 p-4">
      <label htmlFor="f-technique" className="text-xs leading-4 font-bold text-brand-800">Select the technique to take forward <span aria-hidden className="text-req">*</span></label>
      <select id="f-technique" name="technique" required value={algo} onChange={(e) => setAlgo(e.target.value as Series)} className="h-9 max-w-sm rounded-fx-sm border border-line-200 bg-white px-2 text-sm">
        {series.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
      </select>
      <p className="text-[11px] leading-4 text-ink-600">
        {overridden ? "Overridden by you." : "Auto-selected as the best fit"}{fitNote && ` (${fitNote})`} The output of this technique is used in the forecast.
        {overridden && <button type="button" onClick={() => setAlgo(auto)} className="ms-2 font-semibold text-brand-600 hover:underline">Reset to auto</button>}
      </p>
    </div>
  );
}

/** The selected technique's output: forecast volume, a custom YOY growth the user can edit, and the resulting baseline. */
function SelectedOutput({ algo }: { algo: Series }) {
  const f = ALGO_VALUES[algo];
  const months = useVisibleMonths();
  const baseline = (i: number) => fmtNum(f(i));
  return (
    <div className="overflow-x-auto">
      <table className="w-max min-w-full border-collapse text-xs leading-4 text-ink-800">
        <caption className="sr-only">Output of the selected technique: {SERIES.find((s) => s.key === algo)?.label}</caption>
        <thead>
          <tr>
            <th scope="col" className={cn(cell, stickyHead, "left-0 w-56 text-start font-semibold text-ink-500")}>Selected technique output</th>
            {months.map(({ label: m }) => <th key={m} scope="col" className={cn(cell, "min-w-24 bg-surface-sunken text-start font-semibold")}>{m}</th>)}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row" className={cn(cell, rowHead)}>Forecast Volume (Units)</th>
            {months.map(({ label: m, idx: i }) => <td key={m} className={cn(cell, "text-center tabular-nums")}>{i < HISTORY ? "–" : baseline(i)}</td>)}
          </tr>
          <tr className="bg-warning-bg">
            <th scope="row" className={cn(cell, "sticky left-0 z-10 bg-warning-bg text-start font-bold")}>
              Custom YOY Growth (%) <span className="float-end text-[11px] font-normal text-ink-400">Editable</span>
            </th>
            {months.map(({ label: m, idx: i }) => (
              <td key={m} className={cell}>
                <input type="text" name={`yoy-${i + 1}`} defaultValue="0 %" aria-label={`Custom YOY growth ${m}`} className="h-[30px] w-full min-w-16 rounded-fx-sm border border-warning-border bg-white px-2 text-center text-xs" />
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row" className={cn(cell, rowHead)}>
              Custom Baseline (Units) <span className="float-end text-[11px] font-normal text-ink-400">Projected</span>
            </th>
            {months.map(({ label: m, idx: i }) => <td key={m} className={cn(cell, "text-center tabular-nums")}>{i < HISTORY ? "–" : baseline(i)}</td>)}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

const VOLUME_METHODS = ["Historical trend (time series)", "Analog / benchmark", "Manual entry"]; // TODO: confirm the methodology list with the Sandoz users
const EPI_METHODS = ["Epidemiology funnel", "Analog / benchmark", "Manual entry"];

/**
 * Flow: 1 methodology, data source and rationale (below the input table), 2 historical data, 3 every technique runs,
 * 4 review as chart and table, 5 pick one technique (below the chart and table) and take its output forward.
 */
function VolumeView() {
  const country = useActiveCountry();
  const [actuals, setActuals] = React.useState(DEFAULT_ACTUALS);
  const [showAll, setShowAll] = React.useState(false);
  const productType = useFieldValue("product-type", PRODUCT_TYPES[0].id);
  const setProductType = (value: string) => setFieldEdit({ id: "product-type", step: "market-estimation", label: "Product type", value, original: PRODUCT_TYPES[0].id });
  // Techniques are tested behind the scenes; the best fit is picked unless the user overrides it ("" = auto).
  const { ranked, skipped } = React.useMemo(() => rankTechniques(actuals, isSeasonal(productType)), [actuals, productType]);
  const auto = (ranked[0]?.key ?? "linear") as Series;
  const override = useFieldValue(`technique-${country}`, "") as Series | "";
  const algo = override || auto;
  const setAlgo = (value: Series) => setFieldEdit({ id: `technique-${country}`, step: "market-estimation", label: `Selected technique (${country})`, value: value === auto ? "" : value, original: "" });
  const shortlist = React.useMemo<Series[] | null>(() => (showAll ? null : [...new Set<Series>([...ranked.slice(0, SHORTLIST_SIZE).map((r) => r.key as Series), "cagr", "custom", algo])]), [ranked, showAll, algo]);
  const fit = ranked.find((r) => r.key === auto);
  const holtNote = skipped.find((x) => x.key === "holt" && isSeasonal(productType));
  return (
    <ShortlistContext.Provider value={shortlist}>
      <HistoricalInput actuals={actuals} setActuals={setActuals} />
      <MethodSourceFields prefix="hist-volume" step="market-estimation" assumption="Historical market volume" methodologies={VOLUME_METHODS} fixedMethodology={METHODS.vol} />
      <div className="flex flex-wrap items-center justify-between gap-3 px-4">
        <h3 className="text-sm leading-5 font-bold text-ink-900">Trending techniques ({showAll ? "all" : "best fits, CAGR and Custom"})</h3>
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-ink-800">
          <label htmlFor="f-product-type">Product type</label>
          <SelectInput id="f-product-type" name="product-type" options={PRODUCT_TYPES.map((t) => t.id)} value={productType} onChange={(e) => setProductType(e.target.value)} className="h-8 w-40 text-xs" />
          <Button variant="tonal" sm type="button" aria-pressed={showAll} onClick={() => setShowAll((v) => !v)}>{showAll ? "Show best fits" : "Show all"}</Button>
        </div>
      </div>
      {holtNote && <p className="px-4 text-[11px] leading-4 text-ink-500" role="status">Holt-Winters not tested: {holtNote.reason}</p>}
      <AlgorithmTable algo={algo} actuals={actuals} />
      <Chart algo={algo} actuals={actuals} />
      <TechniqueSelector algo={algo} setAlgo={setAlgo} auto={auto} fitNote={fit ? `${SERIES.find((x) => x.key === auto)?.label}: MAPE ${fit.mape.toFixed(1)} %, RMSE ${fmtNum(fit.rmse)}` : ""} overridden={!!override && override !== auto} />
      {algo === "custom" && <SelectedOutput algo={algo} />}
    </ShortlistContext.Provider>
  );
}

/** Copies the Base case assumptions into the chosen scenario. ponytail: mock, nothing is stored per scenario yet. */
function CopyFromBase({ scenario }: { scenario: string }) {
  const [done, setDone] = React.useState(false);
  return (
    <>
      <Button variant="tonal" sm onClick={() => setDone(true)}>Copy from Base</Button>
      {done && <span role="status" className="text-xs font-semibold text-success-700">Base assumptions copied to {scenario}.</span>}
    </>
  );
}

export function MarketEstimationScreen({ id }: { id: string }) {
  // Shared via the edit store so Forecast and Results always show the same single method.
  const method: Method = useFieldValue("methodology", METHODS.vol) === METHODS.epi ? "epi" : "vol";
  const setMethod = (m: Method) => setFieldEdit({ id: "methodology", step: "market-estimation", label: "Market Estimation methodology", value: METHODS[m], original: METHODS.vol });
  const readOnly = React.useContext(ReadOnlyContext);
  const [draft, setDraft] = React.useState<Method>(method);
  const [config, setConfig] = React.useState(false);
  const [warning, setWarning] = React.useState(false);

  // Closing the configuration dialog (Cancel / X / Esc) discards the unapplied selection.
  const closeConfig = () => {
    setConfig(false);
    setDraft(method);
  };
  const proceed = () => {
    setMethod(draft);
    setWarning(false);
    setConfig(false);
  };

  const lead = readOnly ? <span className="text-sm font-semibold text-ink-900">{METHODS[method]}</span> : (
    <Button variant="tonal" sm aria-haspopup="dialog" onClick={() => setConfig(true)}>
      <span>{METHODS[method]}</span> <Icon name="chevron-grey" />
    </Button>
  );
  // Makes it visible that the methodology used to derive these assumptions can be changed.
  const methodNote = (
    <div className="mx-4 flex flex-wrap items-center justify-between gap-3 rounded-fx-md border border-brand-border bg-brand-50 px-4 py-2.5">
      <p className="flex items-center gap-2.5 text-xs leading-[19.5px] text-ink-700">
        <Icon name="callout-info" />
        <span>
          <span className="font-bold text-brand-800">Methodology: {METHODS[method]}.</span> {readOnly ? "Only this method feeds the forecast." : "This is the default for deriving these assumptions. You can change it at any time."}
        </span>
      </p>
    </div>
  );
  const about = (
    <div className="px-4">
      <Callout icon="callout-archive" title="About Market Estimation" className="[&>div]:gap-0">{ABOUT}</Callout>
    </div>
  );

  const [scenario, setScenario] = useScenario();
  return (
    <WorkspacePage id={id} slug="market-estimation">
      <div className="flex flex-wrap items-center gap-3 rounded-fx-lg border border-brand-border bg-brand-50 px-4 py-3">
        <label htmlFor="f-scenario" className="text-xs leading-4 font-bold text-brand-800">Scenario <span aria-hidden className="text-req">*</span></label>
        <SelectInput id="f-scenario" name="scenario" required options={["Base", "Upside", "Downside"]} value={scenario} onChange={(e) => setScenario(e.target.value)} className="h-8 w-40 text-xs" />
        {scenario !== "Base" && <CopyFromBase key={scenario} scenario={scenario} />}
        <p className="text-xs leading-4 text-ink-600">Pick the scenario first. Every assumption on the input sheets is for this scenario.</p>
      </div>
      {method === "epi" ? (
        <div className={matrixCard}>
          <MatrixBar inline title="Select methodology" titleId="estimation-title" lead={lead}>
            <MonthRangeChip />
            <ExportButton />
          </MatrixBar>
          {methodNote}
          <EpiMatrix />
          <MethodSourceFields prefix="epi" step="market-estimation" assumption="Epidemiology inputs" methodologies={EPI_METHODS} fixedMethodology={METHODS.epi} />
          {about}
        </div>
      ) : (
        <div className={matrixCard}>
          <MatrixBar inline title="Select methodology" titleId="vol-title" lead={lead}>
            <MonthRangeChip />
            <ExportButton />
          </MatrixBar>
          {methodNote}
          <VolumeView />
          {about}
        </div>
      )}

      <Dialog
        open={config}
        onClose={closeConfig}
        title="Configuration"
        footer={
          <>
            <Button variant="secondary" onClick={closeConfig}>Cancel</Button>
            <Button variant="dark" aria-haspopup="dialog" onClick={() => setWarning(true)}>
              Save Configuration &amp; Proceed <Icon name="check" />
            </Button>
          </>
        }
      >
        <h3 className="text-xs leading-4 font-bold text-navy-600 ">Market Estimation</h3>
        <Field id="f-methodology" label="Select Methodology" required>
          <SelectInput
            id="f-methodology"
            options={["Epidemiology", "Volume"]}
            value={METHODS[draft]}
            onChange={(e) => setDraft(e.target.value === "Volume" ? "vol" : "epi")}
            className="text-sm text-ink-900"
          />
        </Field>
        <p className="-mt-2 text-[11px] leading-4 text-ink-500">Market Estimation will be performed based on the selected type</p>
      </Dialog>

      <Dialog
        open={warning}
        onClose={() => setWarning(false)}
        danger
        title="Warning"
        footer={
          <>
            <Button variant="ghost" onClick={() => setWarning(false)}>Cancel</Button>
            <Button variant="dark" onClick={proceed}>
              Proceed Anyways <Icon name="arrow-right" />
            </Button>
          </>
        }
      >
        Changing the estimation type will restart the calculation from the beginning.
      </Dialog>
    </WorkspacePage>
  );
}
