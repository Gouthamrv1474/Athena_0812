import { useMemo, useSyncExternalStore } from "react";
import { DEFAULT_HORIZON_MONTHS, DEFAULT_LAUNCH, forecastWindow, type ForecastWindow } from "./forecast-rules";

/**
 * Input-sheet edits shared with Results. Each calendar GranularMatrix publishes its monthly values per row
 * (index 0 = the first month of the forecast window); Results asks for the yearly factor `edited average / loaded value`.
 * ponytail: in-memory, lost on full reload. Persist (localStorage or the API) when edits must survive a refresh.
 */
type Entry = { values: number[]; base: number };
let entries: Record<string, Entry> = {};
const listeners = new Set<() => void>();

export const publishEdits = (rows: Record<string, Entry>) => {
  entries = { ...entries, ...rows };
  listeners.forEach((l) => l());
};
export const getEdit = (name: string) => entries[name];

/** Edited yearly average over the loaded value; 1 when untouched. */
export function yearFactor(name: string, year: number | string): number {
  // "prefix*" multiplies every row whose name starts with the prefix (the user-added epi filters).
  if (name.endsWith("*")) return Object.keys(entries).filter((k) => k.startsWith(name.slice(0, -1))).reduce((t, k) => t * yearFactor(k, year), 1);
  const e = entries[name];
  if (!e || !e.base) return 1;
  const w = currentWindow();
  const from = (Number(year) - w.startYear) * 12 - w.startMonth;
  const slice = e.values.slice(Math.max(from, 0), Math.max(from + 12, 0));
  return slice.length ? slice.reduce((a, b) => a + b, 0) / slice.length / e.base : 1;
}

/** Re-renders on any edit; the returned function has a new identity per edit so useMemo on it recomputes. */
export function useYearFactor() {
  const snap = useSyncExternalStore((cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; }, () => entries, () => entries);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => (name: string, year: number | string) => yearFactor(name, year), [snap]);
}

/** The Create Forecast window, from the setup start and launch dates (defaults until they are edited). Cached so hooks get a stable object. */
let win: ForecastWindow & { key: string } | undefined;
export function currentWindow(): ForecastWindow {
  const start = fieldEdits["start-date"]?.value, launch = fieldEdits["sandoz-launch-date"]?.value;
  const months = Number(fieldEdits["horizon-months"]?.value) || DEFAULT_HORIZON_MONTHS;
  const key = `${start}|${launch}|${months}`;
  if (win?.key !== key) win = { ...forecastWindow(start, launch, months), key };
  return win;
}

/** Index in the forecast window of the Sandoz launch month: Demand and Revenue start there. */
export function launchIndex(): number {
  const w = currentWindow(), m = /^(\d{4})-(\d{2})/.exec(fieldEdits["sandoz-launch-date"]?.value ?? DEFAULT_LAUNCH)!;
  return Math.min(Math.max((+m[1] - w.startYear) * 12 + +m[2] - 1 - w.startMonth, 0), w.months - 1);
}

/** Setup fields the user changed from their loaded (SANITY or default) value, shown on Results. */
export type FieldEdit = { id: string; step: string; label: string; value: string; original: string };
let fieldEdits: Record<string, FieldEdit> = {};

export const getFieldEdit = (id: string) => fieldEdits[id];
export function setFieldEdit(e: FieldEdit) {
  const next = { ...fieldEdits };
  if (e.value === e.original) delete next[e.id]; else next[e.id] = e;
  fieldEdits = next;
  listeners.forEach((l) => l());
}
export function useFieldEdits(step: string): FieldEdit[] {
  const snap = useSyncExternalStore((cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; }, () => fieldEdits, () => fieldEdits);
  return useMemo(() => Object.values(snap).filter((e) => e.step === step), [snap, step]);
}

/** Live value of one setup field (its edit, else `fallback`). */
export function useFieldValue(id: string, fallback: string): string {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; }, () => fieldEdits[id]?.value ?? fallback, () => fallback);
}

/**
 * Epidemiology funnel setup: the user-added eligibility filters and whether the population is prevalence or incidence.
 * ponytail: in-memory like the edits above; persist with the setup data when it must survive a reload.
 */
export type EpiPop = "Prevalence" | "Incidence";
export let epiSetup: { filters: { id: string; label: string; value: string }[]; pop: EpiPop } = { filters: [{ id: "disease-stage-biomarker", label: "Disease Stage/Biomarker %", value: "90 %" }], pop: "Prevalence" };
export const saveEpiSetup = (p: Partial<typeof epiSetup>) => { epiSetup = { ...epiSetup, ...p }; };
