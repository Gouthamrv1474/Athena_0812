"use client";

import * as React from "react";
import { currentWindow, launchIndex } from "@/lib/edit-store";
import type { ForecastWindow } from "@/lib/forecast-rules";
import { Icon } from "../ui";
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Month labels of the forecast window: setup start date to launch + 10 years (see forecastWindow). Cached per window. */
let cache: { w: ForecastWindow; labels: readonly string[] } | undefined;
export function forecastMonths() {
  const w = currentWindow();
  if (cache?.w !== w) cache = { w, labels: Array.from({ length: w.months }, (_, i) => `${MON[(w.startMonth + i) % 12]} ${w.startYear + Math.floor((w.startMonth + i) / 12)}`) };
  return cache.labels;
}

/** Visible month window, shared by every monthly screen (module state, so one choice applies everywhere). */
type Range = { preset: string; start: number; end: number };
let range: Range = { preset: "all", start: 0, end: Infinity };
const listeners = new Set<() => void>();
const setRange = (r: Range) => { range = r; listeners.forEach((l) => l()); };
const ALL: Range = range;
/** `fromLaunch`: Demand and Revenue, whose months start at the Sandoz launch date instead of the model start. */
const useRange = (fromLaunch = false) => {
  const r = React.useSyncExternalStore((cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; }, () => range, () => ALL);
  const n = forecastMonths().length, lo = fromLaunch ? launchIndex() : 0;
  // The window can change when the setup dates change: keep the choice inside it.
  return React.useMemo(() => (r.preset === "all" ? { ...r, start: lo, end: n - 1 } : { ...r, start: Math.max(lo, Math.min(r.start, n - 1)), end: Math.max(lo, Math.min(r.end, n - 1)) }), [r, n, lo]);
};

const span = (s: number, e: number) => `${forecastMonths()[s]} – ${forecastMonths()[e]}`;
const presets = (lo = 0) => {
  const n = forecastMonths().length;
  return [
    { key: "all", label: `All ${n - lo} months (${span(lo, n - 1)})`, start: lo, end: n - 1 },
    ...Array.from({ length: Math.ceil((n - lo) / 12) }, (_, y) => ({ key: `y${y + 1}`, label: `Year ${y + 1} (${span(lo + y * 12, Math.min(lo + y * 12 + 11, n - 1))})`, start: lo + y * 12, end: Math.min(lo + y * 12 + 11, n - 1) })),
  ];
};

/** Months to render, each with its index in the forecast window (use the index for input names). */
export function useVisibleMonths() {
  const r = useRange();
  return React.useMemo(() => forecastMonths().slice(r.start, r.end + 1).map((label, i) => ({ label, idx: r.start + i })), [r]);
}

/** The chosen window as a start index, a length and the calendar month and year of its first month, for screens that build years from it. */
export function useMonthWindow(fromLaunch = false) {
  const r = useRange(fromLaunch);
  return React.useMemo(() => {
    const w = currentWindow(), first = w.startMonth + r.start;
    return { start: r.start, count: r.end - r.start + 1, startMonth: first % 12, startYear: w.startYear + Math.floor(first / 12) };
  }, [r]);
}

const SEL = "cursor-pointer appearance-none bg-transparent pe-2 text-ink-800 focus-visible:outline-none";
const CHIP = "relative inline-flex h-8 cursor-pointer items-center gap-2 rounded-fx-md border border-line-200 bg-surface-hover px-3 text-xs leading-4 font-medium text-ink-600 hover:bg-line-200 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-600";

export function MonthRangeChip({ fromLaunch = false }: { fromLaunch?: boolean } = {}) {
  const r = useRange(fromLaunch), lo = fromLaunch ? launchIndex() : 0;
  const pick = (key: string) => {
    if (key === "custom") return setRange({ ...r, preset: "custom" });
    const p = presets(lo).find((x) => x.key === key)!;
    setRange({ preset: key, start: p.start, end: p.end });
  };
  const month = (label: string, value: number, onChange: (n: number) => void) => (
    <label className={CHIP}>
      <span>{label}</span>
      <select aria-label={`${label} month`} value={value} onChange={(e) => onChange(+e.target.value)} className={SEL}>
        {forecastMonths().map((m, i) => i >= lo && <option key={m} value={i}>{m}</option>)}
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
          {presets(lo).map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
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
