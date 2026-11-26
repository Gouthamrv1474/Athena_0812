"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { MonthRangeChip, useVisibleMonths } from "./month-range";
import { WorkspacePage } from "../chrome";
import { Dialog } from "../dialog";
import { Field, SelectInput } from "../form";
import { Button, Callout, Icon } from "../ui";
import { ExportButton, MatrixBar, matrixCard } from "./market-parts";
import { GranularMatrix, toGranularRows } from "./granular-matrix";

const METHODS = { epi: "Epidemiology", vol: "Volume" } as const;
type Method = keyof typeof METHODS;

const ABOUT = "Defines baseline physical packs and conversion factors essential for subsequent market tier calculations and manufacturing runs.";

// ---- Epidemiology view ----
const EPI_ROWS = [
  { label: "Dx Rate", name: "dx-rate", value: "90 %" },
  { label: "Tx Rate", name: "tx-rate", value: "70 %" },
  { label: "Eligibility %", name: "eligibility", value: "90 %" },
  { label: "Dosage (In Mg)", name: "dosage-in-mg", value: "300 mg" },
  { label: "DoT (# of days)", name: "dot-of-days", value: "365 days" },
  { label: "Compliance (%)", name: "compliance", value: "90 %" },
];

const EPI_GRANULAR = toGranularRows("epi", EPI_ROWS.map((r) => ({ label: r.label, value: r.value })));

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
};
const fmtNum = (n: number) => Math.round(n).toLocaleString("en-US");

// ---- Chart ----
type Series = "linear" | "exp" | "arima" | "sarima" | "sma" | "holt";
const SERIES: { key: Series; label: string; stroke: string; text: string; bg: string; fill: string }[] = [
  { key: "linear", label: "Linear", stroke: "stroke-chart-linear", text: "fill-chart-linear", bg: "bg-chart-linear", fill: "fill-chart-linear" },
  { key: "exp", label: "Exponential Smoothing", stroke: "stroke-chart-exp", text: "fill-chart-exp", bg: "bg-chart-exp", fill: "fill-chart-exp" },
  { key: "arima", label: "ARIMA", stroke: "stroke-chart-arima", text: "fill-chart-arima", bg: "bg-chart-arima", fill: "fill-chart-arima" },
  { key: "sarima", label: "SARIMA", stroke: "stroke-chart-sarima", text: "fill-chart-sarima", bg: "bg-chart-sarima", fill: "fill-chart-sarima" },
  { key: "sma", label: "SMA-Auto", stroke: "stroke-chart-sma", text: "fill-chart-sma", bg: "bg-chart-sma", fill: "fill-chart-sma" },
  { key: "holt", label: "Holt-Winter (Add/Mul)", stroke: "stroke-chart-holt", text: "fill-chart-holt", bg: "bg-chart-holt", fill: "fill-chart-holt" },
];
const actualAt = (idx: number) => (idx < HISTORY ? 40000 + 450 * idx : null);
const valueAt = (key: Series, idx: number) => (idx < HISTORY ? null : ALGO_VALUES[key](idx));
// Tooltip rows and legend are listed alphabetically, as in the design.
const TIPS = [...SERIES].sort((a, b) => a.label.localeCompare(b.label));
const LEGEND = [{ label: "Actual", bg: "bg-chart-actual" }, ...TIPS];
const CHART_TYPES = ["Line", "Area", "Bar"] as const;
const X0 = 70, X1 = 1080, Y0 = 310, YT = 20;

function Chart({ algo, setAlgo }: { algo: Series; setAlgo: (a: Series) => void }) {
  const months = useVisibleMonths();
  const [type, setType] = React.useState<(typeof CHART_TYPES)[number]>("Line");
  const [hover, setHover] = React.useState<number | null>(null);
  const n = months.length;
  const all = months.flatMap((m) => [actualAt(m.idx), ...SERIES.map((s) => valueAt(s.key, m.idx))]).filter((v): v is number => v !== null);
  const raw = Math.max(...all, 1) / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = Math.ceil(raw / mag) * mag;
  const x = (i: number) => X0 + ((X1 - X0) * (i + 0.5)) / n;
  const y = (v: number) => Y0 - ((Y0 - YT) * v) / (step * 4);
  const pts = (get: (idx: number) => number | null) =>
    months.flatMap((m, i) => { const v = get(m.idx); return v === null ? [] : [[x(i), y(v)] as const]; });
  const str = (p: readonly (readonly [number, number])[]) => p.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(" ");
  const sel = SERIES.find((s) => s.key === algo)!;
  const selPts = pts((idx) => valueAt(algo, idx));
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
          <label htmlFor="f-algo">Select the Algorithm:</label>
          <select id="f-algo" value={algo} onChange={(e) => setAlgo(e.target.value as Series)} className="h-8 rounded-fx-sm border border-line-200 bg-surface-sunken px-2 text-xs font-normal text-ink-500">
            {SERIES.map((s) => (
              <option key={s.key} value={s.key}>{s.label}</option>
            ))}
          </select>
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
            {SERIES.map((s) => (
              <polyline key={s.key} points={str(pts((idx) => valueAt(s.key, idx)))} fill="none" strokeWidth="2" className={cn(s.stroke, algo !== s.key && "opacity-20")} />
            ))}
            <polyline points={str(actPts)} fill="none" strokeWidth="2" className="stroke-chart-actual" />
          </>
        )}
        {tip && hover !== null && (
          <>
            <line x1={x(hover)} x2={x(hover)} y1={YT} y2={Y0} strokeDasharray="3 3" className="stroke-line-300" />
            <g transform={`translate(${tipLeft},26)`}>
              <rect width="214" height="128" rx="6" className="fill-white stroke-line-200" />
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
const stickyHead = "sticky z-10 bg-surface-sunken";

function VolumeTable({ algo, setAlgo }: { algo: Series; setAlgo: (a: Series) => void }) {
  const f = ALGO_VALUES[algo];
  const months = useVisibleMonths();
  const baseline = (i: number) => fmtNum(f(i));
  return (
    <div className="overflow-x-auto">
      <table className="w-max min-w-full border-collapse text-xs leading-4 text-ink-800">
        <caption className="sr-only">Monthly baseline volume for the selected algorithm, Jun 2021 to May 2031</caption>
        <thead>
          <tr>
            <th scope="col" className={cn(cell, stickyHead, "left-0 w-44 text-start font-semibold text-ink-500")}>Categories</th>
            <th scope="col" className={cn(cell, stickyHead, "left-44 w-48 text-start font-semibold")}>Select Algorithm</th>
            {months.map(({ label: m }) => (
              <th key={m} scope="col" className={cn(cell, "min-w-24 bg-surface-sunken text-start font-semibold")}>{m}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row" className={cn(cell, "sticky left-0 z-10 bg-white text-start font-medium")}>Historical Market Volume</th>
            <td rowSpan={4} className={cn(cell, "sticky left-44 z-10 bg-white align-top")}>
              <select
                aria-label="Select algorithm"
                value={algo}
                onChange={(e) => setAlgo(e.target.value as Series)}
                className="h-8 w-full rounded-fx-sm border border-line-200 bg-surface-sunken px-2 text-xs"
              >
                {SERIES.map((s) => (
                  <option key={s.key} value={s.key}>{s.label}</option>
                ))}
              </select>
            </td>
            {months.map(({ label: m, idx: i }) => (
              <td key={m} className={cn(cell, "text-center tabular-nums")}>{i < HISTORY ? fmtNum(40000 + 450 * i) : "–"}</td>
            ))}
          </tr>
          <tr>
            <th scope="row" className={cn(cell, "sticky left-0 z-10 bg-white text-start font-medium")}>Forecast Volume (Units)</th>
            {months.map(({ label: m, idx: i }) => (
              <td key={m} className={cn(cell, "text-center tabular-nums")}>{i < HISTORY ? "–" : baseline(i)}</td>
            ))}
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
            <th scope="row" className={cn(cell, "sticky left-0 z-10 bg-white text-start font-medium")}>
              Custom Baseline (Units) <span className="float-end text-[11px] font-normal text-ink-400">Projected</span>
            </th>
            {months.map(({ label: m, idx: i }) => (
              <td key={m} className={cn(cell, "text-center tabular-nums")}>{i < HISTORY ? "–" : baseline(i)}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function VolumeView() {
  const [algo, setAlgo] = React.useState<Series>("linear");
  return (
    <>
      <VolumeTable algo={algo} setAlgo={setAlgo} />
      <Chart algo={algo} setAlgo={setAlgo} />
    </>
  );
}

export function MarketEstimationScreen({ id }: { id: string }) {
  const [method, setMethod] = React.useState<Method>("vol");
  const [draft, setDraft] = React.useState<Method>("vol");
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

  const lead = (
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
          <span className="font-bold text-brand-800">Methodology: {METHODS[method]}.</span> This is the default for deriving these assumptions. You can change it at any time.
        </span>
      </p>
      <Button variant="tonal" sm aria-haspopup="dialog" onClick={() => setConfig(true)}>Change methodology</Button>
    </div>
  );
  const about = (
    <div className="px-4">
      <Callout icon="callout-archive" title="About Market Estimation" className="[&>div]:gap-0">{ABOUT}</Callout>
    </div>
  );

  return (
    <WorkspacePage id={id} slug="market-estimation">
      {method === "epi" ? (
        <div className={matrixCard}>
          <MatrixBar title="Market Estimation" titleId="estimation-title" lead={lead}>
            <MonthRangeChip />
            <ExportButton />
          </MatrixBar>
          {methodNote}
          <GranularMatrix caption="Epidemiology inputs by month" rows={EPI_GRANULAR} monthCount={120} calendar />
          {about}
        </div>
      ) : (
        <div className={matrixCard}>
          <MatrixBar title="Market Estimation" titleId="vol-title" lead={lead}>
            <MonthRangeChip />
            <ExportButton />
            <Button variant="tonal" sm>
              <Icon name="filter" />
              Import from IQVIA
            </Button>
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
