import { useMemo, useSyncExternalStore } from "react";

/**
 * Input-sheet edits shared with Results. Each calendar GranularMatrix publishes its 120 monthly values per row
 * (index 0 = Jun 2021); Results asks for the yearly factor `edited average / loaded value`.
 * ponytail: in-memory, lost on full reload. Persist (localStorage or the API) when edits must survive a refresh.
 */
const FIRST_YEAR = 2021;
const FIRST_MONTH = 5; // June, zero-based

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
  const e = entries[name];
  if (!e || !e.base) return 1;
  const from = (Number(year) - FIRST_YEAR) * 12 - FIRST_MONTH;
  const slice = e.values.slice(Math.max(from, 0), Math.max(from + 12, 0));
  return slice.length ? slice.reduce((a, b) => a + b, 0) / slice.length / e.base : 1;
}

/** Re-renders on any edit; the returned function has a new identity per edit so useMemo on it recomputes. */
export function useYearFactor() {
  const snap = useSyncExternalStore((cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; }, () => entries, () => entries);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => (name: string, year: number | string) => yearFactor(name, year), [snap]);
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
