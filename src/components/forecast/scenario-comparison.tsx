"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, Tooltip, XAxis, YAxis } from "recharts";
import { ChevronDown, Maximize2, Minimize2, X } from "lucide-react";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import { Button } from "@/components/ui/button";
import {
  COUNTRIES,
  COUNTRY_OPTIONS,
  assumptionsForVersion,
  forecastVersion,
  FORECAST_CASES,
  SCENARIO_STRUCTURES,
  scenariosShareStructure,
  INPUT_FLOW,
  type BridgeBar,
  buildCaseBridge,
  type AssumptionCompareRow,
  FY_MAX,
  FY_MIN,
  CHANNELS,
  SEGMENTS,
  SKUS,
  KPI_OPTIONS,
  axisMax,
  axisTicks,
  buildComparisonSeries,
  chartTitle,
  formatAxisTick,
  formatPercent,
  formatPointValue,
  formatSigned,
  kpiOption,
  type ComparisonPoint,
  type Grain,
  type KpiId,
  type SeriesMode,
} from "@/lib/scenario-comparison-data";
import { cn } from "@/lib/utils";

const CURRENT = "var(--chart-1)";
const BASE = "var(--color-navy-800)";
const DOWNSIDE = "var(--chart-5)";
const UPSIDE = "var(--chart-3)";
const ACTUAL = "var(--color-navy-400)";
const COMPARE = "var(--chart-4)";
const chartConfig = {
  current: { label: "Scenario 1", color: CURRENT },
  base: { label: "Base case", color: BASE },
  downside: { label: "Scenario 2", color: DOWNSIDE },
  upside: { label: "Scenario 3", color: UPSIDE },
  actual: { label: "Actual", color: ACTUAL },
  compare: { label: "Compare", color: COMPARE },
} satisfies ChartConfig;

type PanelState = {
  kpi: KpiId;
  country: string;
  compareCountry: string;
  slice: string;
  skuIds: string[];
  channel: string;
  grain: Grain;
  mode: SeriesMode;
  start: number;
  end: number;
  showDownside: boolean;
  showUpside: boolean;
  scenarioIds: string[];
};

const CASE_DEFAULTS = {
  compareCountry: "",
  showDownside: false,
  showUpside: false,
};

const CHART_DEFAULT: PanelState = {
  kpi: "net-sales",
  country: "us",
  slice: "10mg",
  skuIds: ["10mg"],
  channel: "retail",
  grain: "year",
  mode: "ini",
  start: FY_MIN,
  end: FY_MAX,
  scenarioIds: FORECAST_CASES.slice(0, 2).map((item) => item.id),
  ...CASE_DEFAULTS,
};

function sliceControl(_kpi: KpiId) {
  return { label: "SKU", options: SKUS };
}

function CountryFlag({ code }: { code: string }) {
  const frame = "inline-block h-3.5 w-5 shrink-0 overflow-hidden rounded-[2px] ring-1 ring-black/15";
  if (code === "de") {
    return (
      <svg viewBox="0 0 5 3" className={frame} aria-hidden="true">
        <rect width="5" height="1" fill="#000" />
        <rect y="1" width="5" height="1" fill="#dd0000" />
        <rect y="2" width="5" height="1" fill="#ffce00" />
      </svg>
    );
  }
  if (code === "fr") {
    return (
      <svg viewBox="0 0 3 2" className={frame} aria-hidden="true">
        <rect width="1" height="2" fill="#0055a4" />
        <rect x="1" width="1" height="2" fill="#fff" />
        <rect x="2" width="1" height="2" fill="#ef4135" />
      </svg>
    );
  }
  if (code === "it") {
    return (
      <svg viewBox="0 0 3 2" className={frame} aria-hidden="true">
        <rect width="1" height="2" fill="#009246" />
        <rect x="1" width="1" height="2" fill="#fff" />
        <rect x="2" width="1" height="2" fill="#ce2b37" />
      </svg>
    );
  }
  if (code === "es") {
    return (
      <svg viewBox="0 0 3 2" className={frame} aria-hidden="true">
        <rect width="3" height="2" fill="#c60b1e" />
        <rect y="0.5" width="3" height="1" fill="#ffc400" />
      </svg>
    );
  }
  if (code === "gb") {
    return (
      <svg viewBox="0 0 60 30" className={frame} aria-hidden="true">
        <rect width="60" height="30" fill="#012169" />
        <path d="M0 0 L60 30 M60 0 L0 30" stroke="#fff" strokeWidth="8" />
        <path d="M0 0 L60 30 M60 0 L0 30" stroke="#c8102e" strokeWidth="4" />
        <path d="M30 0 V30 M0 15 H60" stroke="#fff" strokeWidth="12" />
        <path d="M30 0 V30 M0 15 H60" stroke="#c8102e" strokeWidth="7" />
      </svg>
    );
  }
  if (code === "br") {
    return (
      <svg viewBox="0 0 20 14" className={frame} aria-hidden="true">
        <rect width="20" height="14" fill="#009b3a" />
        <polygon points="10,1.4 18.4,7 10,12.6 1.6,7" fill="#fedf00" />
        <circle cx="10" cy="7" r="2.5" fill="#002776" />
      </svg>
    );
  }
  if (code === "us") {
    return (
      <svg viewBox="0 0 19 10" className={frame} aria-hidden="true">
        <rect width="19" height="10" fill="#bf0a30" />
        <rect y="1" width="19" height="1" fill="#fff" />
        <rect y="3" width="19" height="1" fill="#fff" />
        <rect y="5" width="19" height="1" fill="#fff" />
        <rect y="7" width="19" height="1" fill="#fff" />
        <rect y="9" width="19" height="1" fill="#fff" />
        <rect width="8" height="5" fill="#002868" />
      </svg>
    );
  }
  if (code === "ca") {
    return (
      <svg viewBox="0 0 3 2" className={frame} aria-hidden="true">
        <rect width="3" height="2" fill="#fff" />
        <rect width="0.75" height="2" fill="#ff0000" />
        <rect x="2.25" width="0.75" height="2" fill="#ff0000" />
      </svg>
    );
  }
  if (code === "jp") {
    return (
      <svg viewBox="0 0 3 2" className={frame} aria-hidden="true">
        <rect width="3" height="2" fill="#fff" />
        <circle cx="1.5" cy="1" r="0.55" fill="#bc002d" />
      </svg>
    );
  }
  if (code === "au") {
    return (
      <svg viewBox="0 0 20 10" className={frame} aria-hidden="true">
        <rect width="20" height="10" fill="#012169" />
        <rect width="9" height="5" fill="#012169" />
        <path d="M0 0 L9 5 M9 0 L0 5" stroke="#fff" strokeWidth="1.4" />
        <path d="M4.5 0 V5 M0 2.5 H9" stroke="#fff" strokeWidth="2" />
        <path d="M4.5 0 V5 M0 2.5 H9" stroke="#c8102e" strokeWidth="1" />
        <circle cx="15" cy="6.5" r="0.7" fill="#fff" />
      </svg>
    );
  }
  return null;
}

function RadioMark({ selected }: { selected: boolean }) {
  return (
    <span
      className={cn(
        "flex size-4 shrink-0 items-center justify-center rounded-full border-2",
        selected ? "border-navy-500" : "border-navy-300",
      )}
      aria-hidden="true"
    >
      {selected ? <span className="size-2 rounded-full bg-navy-500" /> : null}
    </span>
  );
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { id: string; name: string; flag?: string }[];
  onChange: (next: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.id === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn("relative block min-w-0", open && "z-40")}>
      <span className="mb-1.5 block text-xs font-semibold text-navy-500">{label}</span>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "flex h-12 w-full items-center gap-2.5 rounded-xl border-2 bg-white px-3 text-left shadow-sm outline-none transition-colors",
          open ? "border-navy-500 ring-4 ring-navy-500/10" : "border-navy-200 hover:border-navy-500",
        )}
      >
        {selected?.flag ? <CountryFlag code={selected.id} /> : null}
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-navy-800">{selected?.name}</span>
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-full transition-colors",
            open ? "bg-gold-400 text-navy-800" : "bg-navy-500 text-white",
          )}
        >
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
        </span>
      </button>
      {open ? (
        <ul className="absolute z-30 mt-2 max-h-72 w-full overflow-auto rounded-xl border border-navy-200 bg-white py-1.5 shadow-xl">
          {options.map((option) => {
            const active = option.id === value;
            return (
              <li key={option.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(option.id);
                    setOpen(false);
                  }}
                  className={cn(
                    "mx-1.5 flex w-[calc(100%-0.75rem)] items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left text-sm text-navy-800",
                    active ? "bg-navy-50 font-semibold" : "hover:bg-gold-50",
                  )}
                >
                  <RadioMark selected={active} />
                  {option.flag ? <CountryFlag code={option.id} /> : null}
                  <span className="min-w-0 flex-1 truncate">{option.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function TimeRange({
  start,
  end,
  onChange,
}: {
  start: number;
  end: number;
  onChange: (start: number, end: number) => void;
}) {
  const years = Array.from({ length: FY_MAX - FY_MIN + 1 }, (_, index) => FY_MIN + index);
  const options = (from: number, to: number) =>
    years.filter((year) => year >= from && year <= to).map((year) => ({ id: String(year), name: `FY ${year}` }));

  return (
    <div className="flex gap-3">
      <div className="w-36">
        <FilterSelect
          label="From"
          value={String(start)}
          options={options(FY_MIN, end)}
          onChange={(year) => onChange(Number(year), end)}
        />
      </div>
      <div className="w-36">
        <FilterSelect
          label="To"
          value={String(end)}
          options={options(start, FY_MAX)}
          onChange={(year) => onChange(start, Number(year))}
        />
      </div>
    </div>
  );
}

function ComparisonTooltip({
  active,
  payload,
  label,
  axis,
  cases,
}: {
  active?: boolean;
  payload?: readonly { dataKey?: unknown; value?: unknown }[];
  label?: string;
  axis: "k" | "m";
  cases: { id: string; name: string; color: string }[];
}) {
  if (!active || !payload?.length) return null;
  const read = (key: string) => {
    const match = payload.find((item) => item.dataKey === key);
    return typeof match?.value === "number" ? match.value : null;
  };
  const base = read("base");

  const rows = [
    { id: "base", name: "Base case", color: BASE, value: base, variance: null as string | null, percent: null as string | null },
    ...cases.flatMap((item) => {
      const value = read(item.id);
      if (value == null) return [];
      const delta = base == null ? null : value - base;
      return [{
        id: item.id,
        name: item.name,
        color: item.color,
        value,
        variance: delta == null ? null : formatSigned(delta, axis),
        percent: delta == null || base == null || base === 0 ? null : formatPercent(delta / base),
      }];
    }),
  ];

  return (
    <div className="rounded-lg border bg-card px-3 py-2.5 text-xs shadow-md">
      <p className="mb-2 font-semibold text-navy-800">{label}</p>
      <table className="border-separate border-spacing-0">
        <thead>
          <tr>
            <th className="pb-1.5" />
            <th className="pb-1.5 pl-5 text-right text-[11px] font-semibold text-muted-foreground">Value</th>
            <th className="pb-1.5 pl-5 text-right text-[11px] font-semibold text-muted-foreground">Variance</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td className="py-1 pr-2 whitespace-nowrap">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <span className="size-2 shrink-0 rounded-full" style={{ background: row.color }} />
                  {row.name}
                </span>
              </td>
              <td className="py-1 pl-5 text-right tabular font-medium whitespace-nowrap text-navy-800">{formatPointValue(row.value, axis)}</td>
              <td className="py-1 pl-5 text-right whitespace-nowrap">
                {row.variance ? (
                  <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold tabular", varianceTone(row.variance))}>
                    {row.variance}
                    {row.percent ? <span className="ml-1 font-medium">({row.percent})</span> : null}
                  </span>
                ) : (
                  <span className="text-navy-300">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const SCENARIO_LIMIT = 2;

const OUTCOME_KPIS: { id: KpiId; name: string }[] = KPI_OPTIONS.map((item) => ({ id: item.id, name: item.label }));

function ScenarioMultiSelect({ value, onChange }: { value: string[]; onChange: (next: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = FORECAST_CASES.filter((item) => value.includes(item.id)).slice(0, SCENARIO_LIMIT);
  const atLimit = selected.length >= SCENARIO_LIMIT;

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const summary = selected.length === 0 ? "Select a scenario" : selected.map((item) => item.name).join(", ");

  const toggle = (id: string) => {
    if (value.includes(id)) {
      onChange(value.filter((item) => item !== id));
      return;
    }
    if (value.length >= SCENARIO_LIMIT) return;
    onChange([...value, id]);
  };

  return (
    <div ref={rootRef} className={cn("relative block min-w-0", open && "z-40")}>
      <span className="mb-1.5 block text-xs font-semibold text-navy-500">Approved scenario</span>
      <button
        type="button"
        aria-label="Approved scenario"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "flex h-12 w-full items-center gap-2.5 rounded-xl border-2 bg-white px-3 text-left shadow-sm outline-none transition-colors",
          open ? "border-navy-500 ring-4 ring-navy-500/10" : "border-navy-200 hover:border-navy-500",
        )}
      >
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-navy-800">{summary}</span>
        <span className="rounded-full bg-gold-400 px-2 py-0.5 text-[11px] font-bold text-navy-800">
          {selected.length}/{SCENARIO_LIMIT}
        </span>
        <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full", open ? "bg-gold-400 text-navy-800" : "bg-navy-500 text-white")}>
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
        </span>
      </button>
      {open ? (
        <ul className="absolute z-30 mt-2 max-h-72 w-full overflow-auto rounded-xl border border-navy-200 bg-white py-1.5 shadow-xl">
          {FORECAST_CASES.map((item) => {
            const checked = value.includes(item.id);
            const locked = !checked && atLimit;
            return (
              <li key={item.id}>
                <label className={cn("mx-1.5 flex items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-sm text-navy-800", locked ? "cursor-not-allowed opacity-40" : "cursor-pointer", checked ? "bg-navy-50 font-semibold" : !locked && "hover:bg-gold-50")}>
                  <input type="checkbox" className="size-4 accent-navy-500" checked={checked} disabled={locked} onChange={() => toggle(item.id)} />
                  <span className="size-2.5 shrink-0 rounded-full" style={{ background: item.color }} />
                  <span className="min-w-0 flex-1 truncate">{item.name}</span>
                </label>
              </li>
            );
          })}
        </ul>
      ) : null}
      <p className="mt-1.5 text-[11px] leading-[1.3] text-muted-foreground">Approved by the global team. Select 2 scenarios to compare.</p>
    </div>
  );
}

function SkuMultiSelect({ value, onChange }: { value: string[]; onChange: (next: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = SKUS.filter((item) => value.includes(item.id));
  const summary = selected.length === 0 ? "Select a SKU" : selected.map((item) => item.name).join(", ");

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = (id: string) => {
    if (value.includes(id)) {
      if (value.length === 1) return;
      onChange(value.filter((item) => item !== id));
      return;
    }
    onChange([...value, id]);
  };

  return (
    <div ref={rootRef} className={cn("relative block min-w-0", open && "z-40")}>
      <span className="mb-1.5 block text-xs font-semibold text-navy-500">SKU</span>
      <button
        type="button"
        aria-label="SKU"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "flex h-12 w-full items-center gap-2.5 rounded-xl border-2 bg-white px-3 text-left shadow-sm outline-none transition-colors",
          open ? "border-navy-500 ring-4 ring-navy-500/10" : "border-navy-200 hover:border-navy-500",
        )}
      >
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-navy-800">{summary}</span>
        <span className="rounded-full bg-gold-400 px-2 py-0.5 text-[11px] font-bold text-navy-800">
          {selected.length}/{SKUS.length}
        </span>
        <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full", open ? "bg-gold-400 text-navy-800" : "bg-navy-500 text-white")}>
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
        </span>
      </button>
      {open ? (
        <ul className="absolute z-30 mt-2 max-h-72 w-full overflow-auto rounded-xl border border-navy-200 bg-white py-1.5 shadow-xl">
          {SKUS.map((item) => {
            const checked = value.includes(item.id);
            return (
              <li key={item.id}>
                <label className={cn("mx-1.5 flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-sm text-navy-800", checked ? "bg-navy-50 font-semibold" : "hover:bg-gold-50")}>
                  <input type="checkbox" className="size-4 accent-navy-500" checked={checked} onChange={() => toggle(item.id)} />
                  <span className="min-w-0 flex-1 truncate">{item.name}</span>
                </label>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function ComparisonPanel({
  state,
  onChange,
  draftScale = 1,
}: {
  state: PanelState;
  onChange: (next: PanelState) => void;
  draftScale?: number;
}) {
  const kpi = kpiOption(state.kpi);
  const seriesInput = {
    kpi: state.kpi,
    countryId: state.country,
    compareCountryId: state.compareCountry,
    sliceId: state.slice,
    sliceIds: state.skuIds,
    channelId: state.channel,
    mode: state.mode,
    startYear: state.start,
    endYear: state.end,
    draftScale,
  };
  const points = buildComparisonSeries({ ...seriesInput, grain: state.grain });
  const selectedCases = FORECAST_CASES.filter((item) => state.scenarioIds.includes(item.id));
  const chartPoints = points.map((point) => ({ ...point, ...point.cases }));
  const values = chartPoints.flatMap((point) => [point.base, ...selectedCases.map((item) => point.cases[item.id])]).filter((value): value is number => value != null);
  const max = axisMax(values, kpi.axis);
  const ticks = axisTicks(max, kpi.axis);

  return (
    <section className="flex min-w-0 flex-col rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="pb-3 text-sm font-semibold text-navy-800">{chartTitle(state.kpi, state.grain)}</h2>
        <TimeRange start={state.start} end={state.end} onChange={(start, end) => onChange({ ...state, start, end })} />
      </div>

      <ChartContainer config={chartConfig} className="mt-2 aspect-auto h-[320px] w-full">
        <LineChart data={chartPoints} margin={{ top: 12, right: 20, left: 0, bottom: 4 }}>
          <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            interval={0}
            minTickGap={8}
            ticks={axisTickLabels(points, state.grain)}
            tick={(props) => <YearTick {...props} />}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={52}
            interval={0}
            domain={[0, max]}
            ticks={ticks}
            tickFormatter={(value) => formatAxisTick(Number(value), kpi.axis)}
          />
          <Tooltip
            content={(props) => (
              <ComparisonTooltip
                active={props.active}
                payload={props.payload}
                label={props.label == null ? undefined : String(props.label)}
                axis={kpi.axis}
                cases={selectedCases}
              />
            )}
          />
          <Line type="monotone" dataKey="base" name="Base case" stroke={BASE} strokeWidth={1.75} strokeDasharray="5 4" dot={false} connectNulls isAnimationActive={false} />
          {selectedCases.map((item) => (
            <Line key={item.id} type="monotone" dataKey={item.id} name={item.name} stroke={item.color} strokeWidth={2} dot={false} connectNulls isAnimationActive={false} />
          ))}
        </LineChart>
      </ChartContainer>

      <div className="mt-1 flex flex-wrap items-center justify-start gap-x-5 gap-y-1 text-xs leading-snug text-navy-800">
        <LegendSwatch color={BASE} label="Base case" />
        {selectedCases.map((item) => (
          <LegendSwatch key={item.id} color={item.color} label={item.name} solid />
        ))}
      </div>

      {selectedCases.length === 0 ? <p className="mt-4 text-sm text-navy-800">Select at least one scenario to compare with Base case.</p> : null}
    </section>
  );
}

function LegendSwatch({ color, label, solid }: { color: string; label: string; solid?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      {solid ? (
        <span className="size-2.5 rounded-full" style={{ background: color }} />
      ) : (
        <span className="inline-block w-5 border-t-2 border-dashed" style={{ borderColor: color }} />
      )}
      {label}
    </span>
  );
}

function axisTickLabels(points: ComparisonPoint[], grain: Grain) {
  if (grain !== "year") {
    const step = Math.max(1, Math.ceil(points.length / 12));
    return points.filter((_, index) => index % step === 0).map((point) => point.label);
  }
  const picked = points.filter((_, index) => index % 2 === 0);
  const last = points[points.length - 1];
  if (last && picked[picked.length - 1]?.label !== last.label) picked.push(last);
  return picked.map((point) => point.label);
}

function YearTick({
  x = 0,
  y = 0,
  payload,
}: {
  x?: number | string;
  y?: number | string;
  payload?: { value?: string };
}) {
  const label = payload?.value ?? "";
  return (
    <text x={x} y={Number(y) + 12} textAnchor="middle" fill="currentColor" fontSize={11}>
      {label.replace("FY ", "")}
    </text>
  );
}

function scenarioShift(row: AssumptionCompareRow | undefined, scenarioId: string) {
  if (!row || !assumptionChanged(row, scenarioId)) return null;
  if (row.unit === "text") return { kind: "text" as const };
  const next = row.cases[scenarioId] ?? row.base;
  return {
    kind: "number" as const,
    gap: assumptionGap(row.base, next, row.unit),
    ratio: row.base === 0 ? 0 : (next - row.base) / row.base,
  };
}

function ChangeBar({ ratio, label }: { ratio: number; label: string }) {
  const positive = ratio >= 0;
  const fill = Math.max(16, Math.min(100, Math.abs(ratio) / 0.25 * 100));
  return (
    <div className="flex items-center justify-end gap-2">
      <span className="h-1.5 w-16 overflow-hidden rounded-full bg-border">
        <span className="block h-full rounded-full" style={{ width: `${fill}%`, background: positive ? "var(--chart-3)" : "var(--chart-5)" }} />
      </span>
      <span className={cn("font-semibold tabular", positive ? "text-chart-3" : "text-chart-5")}>{label}</span>
    </div>
  );
}

function varianceTone(value: string) {
  const text = value.trim();
  if (text.startsWith("+")) return "bg-chart-3/10 text-chart-3";
  if (text.startsWith("−") || text.startsWith("-")) return "bg-chart-5/10 text-chart-5";
  return "bg-navy-50 text-navy-800";
}

function formatAssumptionValue(value: number, unit: AssumptionCompareRow["unit"]) {
  if (unit === "percent") return `${value}%`;
  if (unit === "months") return `${value} mo`;
  if (unit === "days") return `${value} days`;
  if (unit === "mg") return `${value} mg`;
  if (unit === "currency") return `$${value.toLocaleString("en-US")}`;
  if (unit === "number") return value.toLocaleString("en-US");
  return String(value);
}

function assumptionGap(base: number, next: number, unit: AssumptionCompareRow["unit"]) {
  const delta = next - base;
  const sign = delta > 0 ? "+" : delta < 0 ? "−" : "";
  const abs = Math.abs(delta);
  const amount = unit === "percent"
    ? `${sign}${abs}%`
    : unit === "months"
      ? `${sign}${abs} mo`
      : unit === "days"
        ? `${sign}${abs} days`
        : unit === "mg"
          ? `${sign}${abs} mg`
          : unit === "currency"
            ? `${sign}$${abs.toLocaleString("en-US")}`
            : unit === "number"
              ? `${sign}${abs.toLocaleString("en-US")}`
              : `${sign}${abs}`;
  const percent = base === 0 ? null : formatPercent(delta / base);
  return { amount, percent };
}

function assumptionText(row: AssumptionCompareRow, caseId?: string) {
  if (row.unit !== "text") return formatAssumptionValue(caseId ? (row.cases[caseId] ?? row.base) : row.base, row.unit);
  if (!caseId) return row.baseLabel ?? "";
  return row.caseLabels?.[caseId] ?? row.baseLabel ?? "";
}

function assumptionChanged(row: AssumptionCompareRow, caseId: string) {
  if (row.unit === "text") return (row.caseLabels?.[caseId] ?? row.baseLabel ?? "") !== (row.baseLabel ?? "");
  return (row.cases[caseId] ?? row.base) !== row.base;
}

function assumptionVisible(row: AssumptionCompareRow, countryId: string, skuId: string, channelId: string) {
  if (countryId !== "all") {
    const country = COUNTRIES.find((item) => item.id === countryId);
    if (country && row.country !== country.name) return false;
  }
  if (skuId !== "all") {
    const sku = SKUS.find((item) => item.id === skuId);
    const compact = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
    const where = compact(row.where);
    if (where.includes("sku") && sku && !where.includes(compact(sku.name))) return false;
  }
  const channel = CHANNELS.find((item) => item.id === channelId);
  if (row.detail === "Product type" && channel && row.assumption !== channel.name) return false;
  return true;
}

function AssumptionVariance({
  rows,
  scenarioIds,
  countryId,
  yearStart,
  yearEnd,
  onYearChange,
}: {
  rows: AssumptionCompareRow[];
  scenarioIds: string[];
  countryId: string;
  yearStart: number;
  yearEnd: number;
  onYearChange: (start: number, end: number) => void;
}) {
  const scenarios = FORECAST_CASES.filter((item) => scenarioIds.includes(item.id)).slice(0, SCENARIO_LIMIT);
  const scopedRows = rows.filter((row) => row.year >= yearStart && row.year <= yearEnd && !["Historical Market Volume", "Trending Algorithm", "Custom YOY Growth"].includes(row.assumption) && assumptionVisible(row, countryId, "all", ""));
  const steps = INPUT_FLOW.map((step, index) => ({
    ...step,
    index,
    rows: scopedRows.filter((row) => row.stepId === step.id),
  })).filter((group) => group.rows.length > 0);

  return (
    <section className="m-4 rounded-xl border p-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-navy-800">Assumption analysis</h2>
          <p className="mt-1 text-xs leading-[1.3] text-muted-foreground">Each assumption lists Base case and the selected scenarios. An updated year is highlighted, and the rationale sits under that assumption.</p>
        </div>
        <div className="flex flex-wrap items-end justify-end gap-3">
        <div className="w-36">
          <FilterSelect
            label="From"
            value={String(yearStart)}
            options={Array.from({ length: yearEnd - FY_MIN + 1 }, (_, index) => FY_MIN + index).map((item) => ({ id: String(item), name: String(item) }))}
            onChange={(next) => onYearChange(Number(next), yearEnd)}
          />
        </div>
        <div className="w-36">
          <FilterSelect
            label="To"
            value={String(yearEnd)}
            options={Array.from({ length: FY_MAX - yearStart + 1 }, (_, index) => yearStart + index).map((item) => ({ id: String(item), name: String(item) }))}
            onChange={(next) => onYearChange(yearStart, Number(next))}
          />
        </div>
        </div>
      </div>
      {scenarios.length === 0 ? (
        <p className="mt-4 text-sm text-navy-800">Select at least one scenario to compare with Base case.</p>
      ) : scopedRows.length === 0 ? (
        <p className="mt-4 text-sm text-navy-800">No assumptions for the selected country in {yearStart}–{yearEnd}.</p>
      ) : (
        <div className="mt-4 space-y-4">
          {steps.map((step) => (
            <div key={step.id} className="rounded-xl border border-navy-100 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-black">
                  {step.index + 1}. {step.label}
                </h3>
                <span className="rounded-full bg-navy-50 px-2.5 py-1 text-[11px] font-semibold text-navy-500">{step.detail}</span>
              </div>
              <div className="mt-2 overflow-auto rounded-lg border border-navy-100">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-navy-500 text-white">
                      <th className="px-3 py-2.5 text-left text-xs font-semibold whitespace-nowrap">Assumption</th>
                      <th className="px-3 py-2.5 text-left text-xs font-semibold whitespace-nowrap">Scenario</th>
                      {Array.from({ length: yearEnd - yearStart + 1 }, (_, index) => yearStart + index).map((year) => (
                        <th key={year} className="px-3 py-2.5 text-center text-xs font-semibold whitespace-nowrap">{year}</th>
                      ))}
                      <th className="px-3 py-2.5 text-right text-xs font-semibold whitespace-nowrap">Visual delta envelope</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...new Set(step.rows.map((row) => row.assumption))].map((name) => {
                      const years = Array.from({ length: yearEnd - yearStart + 1 }, (_, offset) => yearStart + offset);
                      const at = (year: number) => step.rows.find((row) => row.assumption === name && row.year === year);
                      const notes = years.flatMap((year) => {
                        const row = at(year);
                        if (!row || !scenarios.some((item) => assumptionChanged(row, item.id))) return [];
                        return [{ year, rationale: row.rationale, suggestedBy: row.suggestedBy }];
                      });
                      const tracks = [{ id: "base", name: "Base case", color: "var(--color-navy-800)" }, ...scenarios];
                      return (
                        <Fragment key={name}>
                          {tracks.map((track, trackIndex) => {
                            const latest = track.id === "base" ? null : years.map((year) => scenarioShift(at(year), track.id)).filter((item) => item != null).at(-1) ?? null;
                            const updated = latest != null;
                            return (
                              <tr key={track.id} className="border-t border-border align-middle">
                                {trackIndex === 0 ? (
                                  <td rowSpan={tracks.length + (notes.length ? 1 : 0)} className="border-r border-border bg-white px-3 py-3 text-left align-middle text-sm font-bold whitespace-nowrap text-navy-800">{name}</td>
                                ) : null}
                                <td className="px-3 py-2.5 text-left whitespace-nowrap">
                                  <span className="inline-flex items-center gap-2 font-semibold" style={{ color: track.color }}>
                                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: track.color }} />
                                    {track.name}
                                    {updated ? <span className="rounded-full bg-gold-100 px-1.5 py-0.5 text-[10px] font-bold tracking-normal text-gold-800">Updated</span> : null}
                                  </span>
                                </td>
                                {years.map((year) => {
                                  const row = at(year);
                                  const shift = track.id === "base" ? null : scenarioShift(row, track.id);
                                  if (!row) return <td key={year} className="px-3 py-2.5 text-center text-navy-300">—</td>;
                                  if (!shift) {
                                    return <td key={year} className="px-3 py-2.5 text-center font-medium tabular text-navy-800">{assumptionText(row, track.id === "base" ? undefined : track.id)}</td>;
                                  }
                                  return (
                                    <td key={year} className="bg-gold-50 px-3 py-2 text-center">
                                      <div className="font-bold tabular" style={{ color: track.color }}>{assumptionText(row, track.id)}</div>
                                      {shift.kind === "text" ? (
                                        <div className="text-[11px] font-semibold text-gold-800">Updated</div>
                                      ) : (
                                        <div className={cn("text-[11px] font-semibold tabular", shift.ratio >= 0 ? "text-chart-3" : "text-chart-5")}>
                                          {shift.gap.amount}{shift.gap.percent ? ` (${shift.gap.percent})` : ""}
                                        </div>
                                      )}
                                    </td>
                                  );
                                })}
                                <td className="px-3 py-2.5 text-right">
                                  {track.id === "base" ? (
                                    <span className="text-[11px] font-medium text-navy-300">Base case</span>
                                  ) : latest == null ? (
                                    <span className="text-navy-300">—</span>
                                  ) : latest.kind === "text" ? (
                                    <span className="font-semibold text-gold-800">Updated</span>
                                  ) : (
                                    <ChangeBar ratio={latest.ratio} label={latest.gap.percent ?? latest.gap.amount} />
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                          {notes.length ? (
                            <tr className="border-t border-border">
                              <td colSpan={years.length + 2} className="bg-gold-50 px-3 py-2.5 text-left text-navy-800">
                                {notes.map((note) => (
                                  <p key={note.year} className="leading-[1.4]">
                                    <span className="font-bold">Rationale · {note.year}.</span> {note.rationale}
                                    <span className="mx-1.5 text-navy-300">·</span>
                                    <span className="font-bold">Suggested by</span> {note.suggestedBy}
                                  </p>
                                ))}
                              </td>
                            </tr>
                          ) : null}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

type CompareView = "outcome" | "assumptions" | "evolution";

const COMPARE_VIEWS: { id: CompareView; name: string }[] = [
  { id: "assumptions", name: "Assumption Analysis" },
  { id: "outcome", name: "KPI Analysis" },
  { id: "evolution", name: "Forecast Evolution Analysis" },
];

function lockedPanelState(state: PanelState): PanelState {
  const control = sliceControl(state.kpi);
  const slice = control.options.some((option) => option.id === state.slice) ? state.slice : control.options[0].id;
  return { ...state, slice };
}

function ViewTabs({ value, onChange }: { value: CompareView; onChange: (next: CompareView) => void }) {
  return (
    <div className="flex flex-wrap gap-x-8 border-b px-5" role="tablist" aria-label="Comparison">
      {COMPARE_VIEWS.map((item) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(item.id)}
            className={cn(
              "-mb-px border-b-2 px-1 py-3 text-sm",
              selected ? "border-navy-500 font-semibold text-navy-800" : "border-transparent text-muted-foreground hover:text-navy-800",
            )}
          >
            {item.name}
          </button>
        );
      })}
    </div>
  );
}

function bridgeFill(bar: BridgeBar) {
  if (bar.kind !== "step") return "var(--chart-1)";
  if (bar.value > 0) return "var(--chart-3)";
  if (bar.value < 0) return "var(--destructive)";
  return "transparent";
}

function bridgeLabel(value: number, axis: "k" | "m") {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  const abs = Math.abs(value);
  if (axis === "k") {
    return `${sign}${abs.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;
  }
  const millions = abs / 1_000_000;
  const digits = millions > 0 && millions < 1 ? 2 : 1;
  return `${sign}${millions.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}M`;
}

function BridgeTick({ x, y, payload }: { x?: string | number; y?: string | number; payload?: { value?: string } }) {
  const left = Number(x);
  const top = Number(y);
  if (!Number.isFinite(left) || !Number.isFinite(top)) return null;
  const name = String(payload?.value ?? "");
  const splitAt = name.length > 16 ? name.lastIndexOf(" ") : -1;
  const lines = splitAt > 0 ? [name.slice(0, splitAt), name.slice(splitAt + 1)] : [name];
  return (
    <text x={left} y={top + 14} textAnchor="middle" fill="var(--color-navy-800)" fontSize={11}>
      {lines.map((line, index) => (
        <tspan key={`${line}-${index}`} x={left} dy={index === 0 ? 0 : 13}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

function CaseBridge({ bars, peak, ticks, axis }: { bars: BridgeBar[]; peak: number; ticks: number[]; axis: "k" | "m" }) {
  return (
    <ChartContainer config={chartConfig} className="mt-2 aspect-auto h-[380px] w-full">
      <BarChart data={bars} margin={{ top: 28, right: 12, left: 0, bottom: 8 }} barCategoryGap="22%">
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} interval={0} height={46} tick={(props) => <BridgeTick {...props} />} />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={52}
          interval={0}
          domain={[0, peak]}
          ticks={ticks}
          tickFormatter={(value) => formatAxisTick(Number(value), axis)}
        />
        <Tooltip
          cursor={{ fill: "var(--color-navy-50)" }}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const bar = payload[0]?.payload as BridgeBar | undefined;
            if (!bar) return null;
            return (
              <div className="rounded-lg border bg-card px-3 py-2 text-xs shadow-md">
                <p className="font-semibold text-navy-800">{bar.label}</p>
                {bar.dimension !== "Total" ? <p className="mt-0.5 text-[11px] text-muted-foreground">{bar.dimension}</p> : null}
                <p className="mt-1 tabular font-medium text-navy-800">{bridgeLabel(bar.value, axis)}</p>
              </div>
            );
          }}
        />
        <Bar dataKey="hidden" stackId="bridge" fill="transparent" isAnimationActive={false} />
        <Bar dataKey="amount" stackId="bridge" isAnimationActive={false} minPointSize={2} maxBarSize={56} radius={[3, 3, 0, 0]}>
          {bars.map((bar) => (
            <Cell key={bar.id} fill={bridgeFill(bar)} />
          ))}
          <LabelList
            dataKey="value"
            position="top"
            content={(props) => {
              const box = props.viewBox as { x?: number; y?: number; width?: number } | undefined;
              const value = typeof props.value === "number" ? props.value : Number(props.value);
              if (!box || box.x == null || box.y == null || box.width == null || !Number.isFinite(value)) return null;
              return (
                <text x={box.x + box.width / 2} y={box.y - 8} textAnchor="middle" fill="var(--color-navy-800)" fontSize={11}>
                  {bridgeLabel(value, axis)}
                </text>
              );
            }}
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}

function ForecastEvolution({
  state,
  scenarioIds,
  comparable,
  startYear,
  endYear,
  onYearChange,
}: {
  state: PanelState;
  scenarioIds: string[];
  comparable: boolean;
  startYear: number;
  endYear: number;
  onYearChange: (start: number, end: number) => void;
}) {
  const selected = FORECAST_CASES.filter((item) => scenarioIds.includes(item.id)).slice(0, SCENARIO_LIMIT);
  const from = selected[0];
  const to = selected[1];
  const kpi = kpiOption("net-sales");
  const rangeLabel = startYear === endYear ? `FY ${startYear}` : `FY ${startYear}–FY ${endYear}`;
  if (!from || !to) {
    return (
      <section className="flex min-w-0 flex-col rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <p className="text-sm text-muted-foreground">Select 2 scenarios to compare.</p>
          <TimeRange start={startYear} end={endYear} onChange={onYearChange} />
        </div>
      </section>
    );
  }
  if (!comparable) {
    const leftStructure = SCENARIO_STRUCTURES[from.structure].name;
    const rightStructure = SCENARIO_STRUCTURES[to.structure].name;
    return (
      <section className="flex min-w-0 flex-col rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="pb-3">
            <h2 className="text-sm font-semibold text-navy-800">{from.name} vs {to.name}</h2>
            <p className="mt-1 max-w-xl text-xs leading-[1.4] text-muted-foreground">
              {from.name} uses a {leftStructure.toLowerCase()} structure. {to.name} uses a {rightStructure.toLowerCase()} structure. Pick two scenarios that share a structure to see the bridge.
            </p>
          </div>
          <TimeRange start={startYear} end={endYear} onChange={onYearChange} />
        </div>
      </section>
    );
  }
  const points = buildComparisonSeries({
    kpi: "net-sales",
    countryId: state.country,
    compareCountryId: state.compareCountry,
    sliceId: state.slice,
    channelId: state.channel,
    grain: "year",
    mode: "ini",
    startYear,
    endYear,
  });
  const bars = buildCaseBridge(points, from.id, from.name, to.id, to.name);
  const edges = bars.flatMap((bar) => [bar.hidden, bar.hidden + bar.amount]);
  const peak = axisMax([Math.max(0, ...edges) * 1.14], kpi.axis);
  const ticks = axisTicks(peak, kpi.axis);

  return (
    <section className="flex min-w-0 flex-col rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="pb-3">
          <h2 className="text-sm font-semibold text-navy-800">
            <span className="mr-2 inline-block size-2.5 rounded-full align-middle" style={{ background: from.color }} />
            {from.name} vs {to.name}
          </h2>
          <p className="mt-1 max-w-xl text-xs leading-[1.3] text-muted-foreground">
            Net sales added across {rangeLabel}. The middle bars are how {to.name} differs from {from.name}. They add up to the bar on the right.
          </p>
        </div>
        <TimeRange start={startYear} end={endYear} onChange={onYearChange} />
      </div>
      <CaseBridge bars={bars} peak={peak} ticks={ticks} axis={kpi.axis} />
      <div className="mt-1 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs leading-snug text-navy-800">
        <LegendSwatch color="var(--chart-1)" label="Total" solid />
        <LegendSwatch color="var(--chart-3)" label="Increase" solid />
        <LegendSwatch color="var(--destructive)" label="Decrease" solid />
      </div>
    </section>
  );
}

export function ScenarioComparison() {
  const router = useRouter();
  const [fullscreen, setFullscreen] = useState(false);
  const [chart, setChart] = useState<PanelState>(CHART_DEFAULT);
  const [evolutionIds, setEvolutionIds] = useState<string[]>(FORECAST_CASES.slice(0, 2).map((item) => item.id));
  const [assumptionStart, setAssumptionStart] = useState(2026);
  const [assumptionEnd, setAssumptionEnd] = useState(2028);
  const [evolutionStart, setEvolutionStart] = useState(2027);
  const [evolutionEnd, setEvolutionEnd] = useState(2031);
  const [view, setView] = useState<CompareView>("assumptions");
  const [dismissedPair, setDismissedPair] = useState<string | null>(null);
  const evolutionPair = FORECAST_CASES.filter((item) => evolutionIds.includes(item.id)).slice(0, SCENARIO_LIMIT);
  const evolutionComparable = evolutionPair.length < 2 || scenariosShareStructure(evolutionPair[0].id, evolutionPair[1].id);
  const evolutionPairKey = evolutionPair.map((item) => item.id).join("|");
  const showStructureNotice = view === "evolution" && !evolutionComparable && dismissedPair !== evolutionPairKey;
  const version = forecastVersion("v3");
  const assumptionRows = assumptionsForVersion("v3");

  /* eslint-disable react-hooks/set-state-in-effect -- one-off normalisation of the selected cases against the static case list */
  useEffect(() => {
    setChart((current) => {
      const scenarioIds = FORECAST_CASES.map((item) => item.id).filter((id) => current.scenarioIds.includes(id)).slice(0, SCENARIO_LIMIT);
      if (scenarioIds.length === current.scenarioIds.length && scenarioIds.every((id, index) => id === current.scenarioIds[index])) return current;
      return { ...current, scenarioIds };
    });
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const updateChart = (next: PanelState) => {
    const control = sliceControl(next.kpi);
    const slice = control.options.some((option) => option.id === next.slice) ? next.slice : control.options[0].id;
    const scenarioIds = FORECAST_CASES.map((item) => item.id).filter((id) => next.scenarioIds.includes(id)).slice(0, SCENARIO_LIMIT);
    setChart({ ...next, slice, scenarioIds });
  };

  return (
    <div className={cn(fullscreen && "fixed inset-0 z-50 overflow-auto bg-background p-4 lg:p-6")}>
      <style>{`
        .sandoz-compare {
          line-height: 1.3;
          letter-spacing: -0.01em;
        }
      `}</style>

      <div className="sandoz-compare mx-auto flex min-h-full max-w-[1400px] flex-col rounded-xl border bg-card shadow-sm">
        <header className="flex items-start justify-between gap-4 border-b px-5 py-4">
          <div>
            <h1 className="text-lg font-bold leading-[1.3] tracking-[-0.01em] text-navy-800">Scenario Comparison</h1>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label={fullscreen ? "Exit full screen" : "Full screen"}
              onClick={() => setFullscreen((open) => !open)}
              className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-navy-800"
            >
              {fullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
            </button>
            <button
              type="button"
              aria-label="Close comparison"
              onClick={() => router.push("/")}
              className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-navy-800"
            >
              <X className="size-4" />
            </button>
          </div>
        </header>

        <ViewTabs value={view} onChange={setView} />

        <div className="px-5 pt-4">
          <div className={cn("grid gap-4 rounded-xl border border-navy-100 bg-navy-50 p-3", view === "assumptions" ? "sm:grid-cols-2" : view === "outcome" ? "sm:grid-cols-2 lg:grid-cols-5" : "sm:grid-cols-2 lg:grid-cols-4")}>
            <FilterSelect label="Country" value={chart.country} options={COUNTRY_OPTIONS} onChange={(country) => updateChart({ ...chart, country })} />
            {view === "assumptions" ? null : view === "outcome" ? (
              <>
                <FilterSelect label="Segmentation" value={chart.channel} options={SEGMENTS} onChange={(channel) => updateChart({ ...chart, channel })} />
                <SkuMultiSelect value={chart.skuIds} onChange={(skuIds) => updateChart({ ...chart, skuIds })} />
              </>
            ) : (
              <>
                <FilterSelect label="SKU" value={chart.slice} options={SKUS} onChange={(slice) => updateChart({ ...chart, slice })} />
                <FilterSelect label="Channel" value={CHANNELS.some((item) => item.id === chart.channel) ? chart.channel : "retail"} options={CHANNELS} onChange={(channel) => updateChart({ ...chart, channel })} />
              </>
            )}
            {view === "outcome" ? (
              <FilterSelect
                label="KPI"
                value={chart.kpi}
                options={OUTCOME_KPIS}
                onChange={(kpi) => updateChart({ ...chart, kpi: kpi as KpiId })}
              />
            ) : null}
            <ScenarioMultiSelect
              value={view === "evolution" ? evolutionIds : chart.scenarioIds}
              onChange={(scenarioIds) => {
                if (view === "evolution") setEvolutionIds(scenarioIds);
                else updateChart({ ...chart, scenarioIds });
              }}
            />
          </div>
        </div>

        {view === "assumptions" ? (
          <AssumptionVariance
            rows={assumptionRows}
            scenarioIds={chart.scenarioIds}
            countryId={chart.country}
            yearStart={assumptionStart}
            yearEnd={assumptionEnd}
            onYearChange={(start, end) => {
              setAssumptionStart(start);
              setAssumptionEnd(end);
            }}
          />
        ) : view === "evolution" ? (
          <div className="p-4">
            <ForecastEvolution
              state={lockedPanelState(chart)}
              scenarioIds={evolutionIds}
              comparable={evolutionComparable}
              startYear={evolutionStart}
              endYear={evolutionEnd}
              onYearChange={(start, end) => {
                setEvolutionStart(start);
                setEvolutionEnd(end);
              }}
            />
          </div>
        ) : (
        <div className="p-4">
          <ComparisonPanel
            state={lockedPanelState(chart)}
            onChange={updateChart}
            draftScale={version.scale}
          />
        </div>
        )}

        {showStructureNotice && evolutionPair[0] && evolutionPair[1] ? (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4" onClick={() => setDismissedPair(evolutionPairKey)}>
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="structure-notice-title"
              className="w-full max-w-md rounded-xl border bg-card p-5 shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <h2 id="structure-notice-title" className="text-base font-bold text-navy-800">These scenarios cannot be compared</h2>
              <p className="mt-2 text-sm leading-[1.4] text-muted-foreground">
                {evolutionPair[0].name} and {evolutionPair[1].name} are built from different drivers. The bridge only adds up when both scenarios share a structure.
              </p>
              <ul className="mt-3 space-y-2 text-sm leading-[1.4] text-navy-800">
                {Object.entries(SCENARIO_STRUCTURES).map(([id, structure]) => (
                  <li key={id}>
                    <span className="font-semibold">{structure.name}.</span> {structure.detail}. {FORECAST_CASES.filter((item) => item.structure === id).map((item) => item.name).join(", ")}.
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex justify-end">
                <Button className="bg-navy-500 hover:bg-navy-600" onClick={() => setDismissedPair(evolutionPairKey)}>Got it</Button>
              </div>
            </div>
          </div>
        ) : null}

        <footer className="mt-auto flex justify-end gap-2 border-t px-5 py-4">
          <Button variant="outline" size="lg" onClick={() => router.back()}>
            Back
          </Button>
          <Button size="lg" className="bg-navy-500 px-5 hover:bg-navy-600" onClick={() => router.push("/forecast/sdz-ustekinumab/outputs")}>
            Done
          </Button>
        </footer>
      </div>
    </div>
  );
}
