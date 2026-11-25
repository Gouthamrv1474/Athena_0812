"use client";

import * as React from "react";
import { Icon } from "../ui";
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** The 120-month forecast window: Jun 2021 to May 2031. */
export const FORECAST_MONTHS: readonly string[] = Array.from({ length: 120 }, (_, i) => `${MON[(5 + i) % 12]} ${2021 + Math.floor((5 + i) / 12)}`);


/** Visible month window, shared by every monthly screen (module state, so one choice applies everywhere). */
type Range = { preset: string; start: number; end: number };
const ALL: Range = { preset: "all", start: 0, end: FORECAST_MONTHS.length - 1 };
let range = ALL;
const listeners = new Set<() => void>();
const setRange = (r: Range) => { range = r; listeners.forEach((l) => l()); };
const useRange = () => React.useSyncExternalStore((cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; }, () => range, () => ALL);

const span = (s: number, e: number) => `${FORECAST_MONTHS[s]} – ${FORECAST_MONTHS[e]}`;
const PRESETS = [
  { key: "all", label: `All 120 months (${span(0, 119)})`, start: 0, end: 119 },
  ...Array.from({ length: 10 }, (_, y) => ({ key: `y${y + 1}`, label: `Year ${y + 1} (${span(y * 12, y * 12 + 11)})`, start: y * 12, end: y * 12 + 11 })),
];

/** Months to render, each with its index in the 120-month window (use the index for input names). */
export function useVisibleMonths() {
  const r = useRange();
  return React.useMemo(() => FORECAST_MONTHS.slice(r.start, r.end + 1).map((label, i) => ({ label, idx: r.start + i })), [r]);
}

/** The chosen window as a start index, a length and the calendar month and year of its first month, for screens that build years and quarters from it. */
export function useMonthWindow() {
  const r = useRange();
  return React.useMemo(() => ({ start: r.start, count: r.end - r.start + 1, startMonth: (5 + r.start) % 12, startYear: 2021 + Math.floor((5 + r.start) / 12) }), [r]);
}

const SEL = "cursor-pointer appearance-none bg-transparent pe-2 text-ink-800 focus-visible:outline-none";
const CHIP = "relative inline-flex h-8 cursor-pointer items-center gap-2 rounded-fx-md border border-line-200 bg-surface-hover px-3 text-xs leading-4 font-medium text-ink-600 hover:bg-line-200 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-600";

export function MonthRangeChip() {
  const r = useRange();
  const pick = (key: string) => {
    if (key === "custom") return setRange({ ...r, preset: "custom" });
    const p = PRESETS.find((x) => x.key === key)!;
    setRange({ preset: key, start: p.start, end: p.end });
  };
  const month = (label: string, value: number, onChange: (n: number) => void) => (
    <label className={CHIP}>
      <span>{label}</span>
      <select aria-label={`${label} month`} value={value} onChange={(e) => onChange(+e.target.value)} className={SEL}>
        {FORECAST_MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}
      </select>
      <Icon name="chevron-grey" className="pointer-events-none" />
    </label>
  );
  return (
    <>
      <label className={CHIP}>
        <Icon name="calendar-blue" className="pointer-events-none" />
        <span>Months:</span>
        <select aria-label="Month range" value={r.preset} onChange={(e) => pick(e.target.value)} className={SEL}>
          {PRESETS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
          <option value="custom">Custom range…</option>
        </select>
        <Icon name="chevron-grey" className="pointer-events-none" />
      </label>
      {r.preset === "custom" && (
        <>
          {month("From", r.start, (s) => setRange({ preset: "custom", start: s, end: Math.max(s, r.end) }))}
          {month("To", r.end, (e) => setRange({ preset: "custom", start: Math.min(r.start, e), end: e }))}
        </>
      )}
    </>
  );
}
