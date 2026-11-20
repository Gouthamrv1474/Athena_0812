"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { WorkspacePage } from "../chrome";
import { Dialog } from "../dialog";
import { Field, SelectInput } from "../form";
import { Button, Callout, Icon } from "../ui";
import { ExportButton, MatrixBar, MonthSelect, matrixCard } from "./market-parts";
import { GranularMatrix, type GranularRow } from "./granular-matrix";

const METHODS = { epi: "Epidemiology", vol: "Volume" } as const;
type Method = keyof typeof METHODS;

const MONTH_RANGES = ["Jan 2026 – May 2026", "Jan 2026 – Dec 2026", "Jan 2026 – Dec 2027"] as const;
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

/** Epidemiology rows as numbers with their units, for the progressive sheet. The unit is whatever follows the number. */
const EPI_GRANULAR: GranularRow[] = EPI_ROWS.map((r) => ({ label: r.label, name: r.name, unit: r.value.replace(/^[\d.\s]+/, ""), value: parseFloat(r.value), agg: "avg" }));
/** Months in each range the user can pick, counted from January 2026. */
const MONTHS_IN_RANGE: Record<string, number> = { "Jan 2026 – May 2026": 5, "Jan 2026 – Dec 2026": 12, "Jan 2026 – Dec 2027": 24 };

// ---- Volume view ----
const YEARS = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033];
const EXP = ["63,214", "74,967", "88,906", "105,435", "125,038", "148,286", "175,856", "208,552"];
const STAT_ROWS: { label: string; values: string[] }[] = [
  { label: "Linear", values: ["56,343", "61,259", "66,175", "71,105", "76,021", "80,938", "85,854", "90,784"] },
  { label: "Exponential Smoothing", values: EXP },
  { label: "ARIMA", values: Array(8).fill("41,583") },
  { label: "SARIMA", values: Array(8).fill("41,583") },
  { label: "SMA-Auto", values: ["47,008", "48,484", "49,843", "48,445", "48,924", "49,071", "48,813", "48,936"] },
  { label: "Holt-Winter (Add/Mul)", values: EXP },
];
const BASELINE = Array(8).fill("56,343");

// ---- Chart ----
type Series = "linear" | "exp" | "arima" | "sarima" | "sma" | "holt";
const OBJ = (key: Series, label: string, tip: string, points: string, stroke: string, text: string, bg: string) => ({ key, label, tip, points, stroke, text, bg });
const SERIES = [
  OBJ("linear", "Linear", "80,938", "214.3,282.8 286.4,282.8 358.6,280.4 430.7,278.0 502.9,275.6 575.0,273.3 647.1,270.9 719.3,268.5 791.4,266.1 863.6,263.7 935.7,261.4 1007.9,259.0 1080.0,256.6", "stroke-chart-linear", "fill-chart-linear", "bg-chart-linear"),
  OBJ("exp", "Exponential Smoothing", "148,286", "214.3,282.8 286.4,279.4 358.6,273.8 430.7,267.0 502.9,259.0 575.0,249.6 647.1,238.3 719.3,225.0 791.4,209.2 863.6,190.6 935.7,168.5 1007.9,142.3 1080.0,111.2", "stroke-chart-exp", "fill-chart-exp", "bg-chart-exp"),
  OBJ("arima", "ARIMA", "41,583", "214.3,282.8 286.4,289.9 358.6,289.9 430.7,289.9 502.9,289.9 575.0,289.9 647.1,289.9 719.3,289.9 791.4,289.9 863.6,289.9 935.7,289.9 1007.9,289.9 1080.0,289.9", "stroke-chart-arima", "fill-chart-arima", "bg-chart-arima"),
  OBJ("sarima", "SARIMA", "41,583", "214.3,282.8 286.4,289.9 358.6,289.9 430.7,289.9 502.9,289.9 575.0,289.9 647.1,289.9 719.3,289.9 791.4,289.9 863.6,289.9 935.7,289.9 1007.9,289.9 1080.0,289.9", "stroke-chart-sarima", "fill-chart-sarima", "bg-chart-sarima"),
  OBJ("sma", "SMA-Auto", "49,071", "214.3,282.8 286.4,287.3 358.6,286.6 430.7,285.9 502.9,286.6 575.0,286.4 647.1,286.3 719.3,286.4 791.4,286.3 863.6,286.4 935.7,286.4 1007.9,286.4 1080.0,286.4", "stroke-chart-sma", "fill-chart-sma", "bg-chart-sma"),
  OBJ("holt", "Holt-Winter (Add/Mul)", "148,286", "214.3,282.8 286.4,279.4 358.6,273.8 430.7,267.0 502.9,259.0 575.0,249.6 647.1,238.3 719.3,225.0 791.4,209.2 863.6,190.6 935.7,168.5 1007.9,142.3 1080.0,111.2", "stroke-chart-holt", "fill-chart-holt", "bg-chart-holt"),
];
const ACTUAL_POINTS = "70.0,296.5 142.1,292.6 214.3,282.8";
// Tooltip rows and legend are listed alphabetically, as in the design.
const TIP_ORDER: Series[] = ["arima", "exp", "holt", "linear", "sarima", "sma"];
const TIPS = TIP_ORDER.map((k) => SERIES.find((s) => s.key === k)!);
const LEGEND = [{ label: "Actual", bg: "bg-chart-actual" }, { label: "User Customization", bg: "bg-chart-custom" }, ...TIPS];
const CHART_YEARS = Array.from({ length: 15 }, (_, i) => 2023 + i);
const xAt = (i: number) => 70 + (1010 / 14) * i;
const CHART_TYPES = ["Line", "Area", "Bar"] as const;

function Chart() {
  const [algo, setAlgo] = React.useState<Series>("linear");
  const [type, setType] = React.useState<(typeof CHART_TYPES)[number]>("Line");
  return (
    <section aria-labelledby="chart-title" className="mx-4 rounded-fx-lg border border-line-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="chart-title" className="text-sm leading-5 font-bold text-ink-900">Base Line Volume Trending (Units)</h3>
        <div className="flex items-center gap-3 text-xs leading-4 font-semibold text-ink-800">
          <label htmlFor="f-algo">Select the Algorithm:</label>
          <select
            id="f-algo"
            value={algo}
            onChange={(e) => setAlgo(e.target.value as Series)}
            className="h-8 rounded-fx-sm border border-line-200 bg-surface-sunken px-2 text-xs font-normal text-ink-500"
          >
            {SERIES.map((s) => (
              <option key={s.key} value={s.key}>{s.label}</option>
            ))}
          </select>
          <div role="group" aria-label="Chart type" className="inline-flex rounded-fx-sm bg-surface-hover p-1">
            {CHART_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={type === t}
                onClick={() => setType(t)}
                className={cn("rounded-fx-sm px-2 py-1 text-xs font-normal text-ink-500", type === t && "bg-white font-semibold text-ink-900 shadow-fx-xs")}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>
      <svg viewBox="0 0 1100 360" role="img" aria-label="Line chart of baseline volume by forecasting algorithm, 2023 to 2037. Values are listed in the table above." className="mt-4 block h-auto w-full font-mono">
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <line x1="70" x2="1080" y1={310 - 72.5 * i} y2={310 - 72.5 * i} strokeDasharray="3 3" className="stroke-chart-grid" />
            <text x="60" y={314 - 72.5 * i} textAnchor="end" className="fill-chart-axis text-xs">{(i * 150000).toLocaleString("en-US")}</text>
          </g>
        ))}
        {CHART_YEARS.map((y, i) => (
          <text key={y} x={xAt(i)} y="334" textAnchor="middle" className={cn("text-xs", y === 2031 ? "fill-ink-900 font-bold" : "fill-chart-axis")}>{y}</text>
        ))}
        {SERIES.map((s) => (
          <polyline key={s.key} points={s.points} fill="none" strokeWidth="2" className={cn(s.stroke, algo !== s.key && "opacity-20")} />
        ))}
        <polyline points={ACTUAL_POINTS} fill="none" strokeWidth="2" className="stroke-chart-actual" />
        <line x1="647.1" x2="647.1" y1="20" y2="310" strokeDasharray="3 3" className="stroke-line-300" />
        <g transform="translate(540.1,26)">
          <rect width="214" height="114" rx="6" className="fill-white stroke-line-200" />
          <text x="10" y="18" className="fill-ink-900 text-xs font-bold">2031</text>
          {TIPS.map((s, i) => (
            <React.Fragment key={s.key}>
              <text x="10" y={36 + 14 * i} className={cn(s.text, "text-[11px]")}>{s.label} :</text>
              <text x="204" y={36 + 14 * i} textAnchor="end" className={cn(s.text, "text-[11px]")}>{s.tip}</text>
            </React.Fragment>
          ))}
        </g>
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

const trendCell = "border border-line-200 px-3 py-2";

function GroupHead({ rows, label }: { rows: number; label: string }) {
  return (
    <th scope="rowgroup" rowSpan={rows} className={cn(trendCell, "w-14 bg-surface-sunken text-center align-middle text-xs font-medium text-ink-400")}>
      <span className="inline-block rotate-180 [writing-mode:vertical-rl]">{label}</span>
    </th>
  );
}

function VolumeTable() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[52rem] border-collapse text-xs leading-4 text-ink-800">
        <caption className="sr-only">Baseline volume by trending algorithm, 2026 to 2033</caption>
        <thead>
          <tr>
            {["Category", "Trending Algorithms", ...YEARS].map((h, i) => (
              <th key={h} scope="col" className={cn(trendCell, "bg-surface-sunken text-start font-semibold", i === 0 && " text-ink-500 ")}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {STAT_ROWS.map((r, i) => (
            <tr key={r.label}>
              {i === 0 && <GroupHead rows={STAT_ROWS.length} label="Statistical Models" />}
              <th scope="row" className={cn(trendCell, "text-start font-medium text-ink-800")}>{r.label}</th>
              {r.values.map((v, j) => (
                <td key={j} className={cn(trendCell, "text-center tabular-nums")}>{v}</td>
              ))}
            </tr>
          ))}
          <tr className="bg-warning-bg">
            <GroupHead rows={2} label="Customization" />
            <th scope="row" className={cn(trendCell, "text-start font-bold")}>
              Custom YOY Growth (%) <span className="float-end text-[11px] font-normal text-ink-400">Editable</span>
            </th>
            {YEARS.map((y) => (
              <td key={y} className={cn(trendCell, "text-center")}>
                <input
                  type="text"
                  name={`yoy-${y}`}
                  defaultValue="0 %"
                  aria-label={`Custom YOY growth ${y}`}
                  className="h-[30px] w-full max-w-20 rounded-fx-sm border border-warning-border bg-white px-2 text-center text-xs"
                />
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row" className={cn(trendCell, "text-start font-medium text-ink-800")}>
              Custom Baseline (Units) <span className="float-end text-[11px] font-normal text-ink-400">Projected</span>
            </th>
            {BASELINE.map((v, j) => (
              <td key={j} className={cn(trendCell, "text-center tabular-nums")}>{v}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export function MarketEstimationScreen({ id }: { id: string }) {
  const [method, setMethod] = React.useState<Method>("epi");
  const [range, setRange] = React.useState<string>(MONTH_RANGES[0]);
  const [draft, setDraft] = React.useState<Method>("epi");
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
            <MonthSelect options={MONTH_RANGES} value={range} onChange={setRange} />
            <ExportButton />
          </MatrixBar>
          <GranularMatrix caption="Epidemiology inputs by month" rows={EPI_GRANULAR} monthCount={MONTHS_IN_RANGE[range] ?? 5} />
          {about}
        </div>
      ) : (
        <div className={matrixCard}>
          <MatrixBar title="Market Estimation" titleId="vol-title" lead={lead}>
            <MonthSelect options={MONTH_RANGES} value={range} onChange={setRange} />
            <ExportButton />
            <Button variant="tonal" sm>
              <Icon name="filter" />
              Import from IQVIA
            </Button>
          </MatrixBar>
          <VolumeTable />
          <Chart />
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
