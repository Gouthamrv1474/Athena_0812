"use client";

import { useSyncExternalStore } from "react";

/** Market-segmentation selection, shared by the Market & Channel setup page and every screen that lists segments. */
export type SegmentGroup = { name: string; leaves: string[]; custom?: boolean };
/** `types`: per country, the chosen segmentation types in priority order (absent = the country's configured defaults). */
export type SegmentState = { groups: SegmentGroup[]; checked: string[]; types: Record<string, string[]>; extra?: Record<string, string[]> };
/** `extra`: per country, additional hierarchy used on Revenue Estimation only (never shown on Demand). */
export const CUSTOM = "Custom"; // type option that stands for every user-defined category

export const segKey = (group: string, leaf: string) => `${group} - ${leaf}`;

export const DEFAULT_SEGMENTS: SegmentState = {
  groups: [
    { name: "Product Type", leaves: ["Retail", "Hospital"] },
    { name: "Payer", leaves: ["Public", "Private", "Medicare", "Medicaid"] },
    { name: "Procurement", leaves: ["Tender", "Non - Tender"] },
    { name: "Channel", leaves: ["Retail pharmacy", "Hospital"] },
    { name: "Molecule", leaves: ["Semaglutide"] },
    { name: "Sub-national or Provinces", leaves: ["Ontario", "Quebec", "British Columbia", "Alberta"] },
  ],
  types: {},
  checked: ["Sub-national or Provinces - Ontario", "Sub-national or Provinces - Quebec", "Sub-national or Provinces - British Columbia", "Sub-national or Provinces - Alberta", "Channel - Retail pharmacy", "Channel - Hospital", "Product Type - Retail", "Product Type - Hospital", "Payer - Public", "Payer - Private", "Payer - Medicare", "Payer - Medicaid"],
};

const STORAGE = "athena-segments-v6";
let state = DEFAULT_SEGMENTS;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  loaded = true;
  try {
    const raw = sessionStorage.getItem(STORAGE);
    if (raw) state = JSON.parse(raw) as SegmentState;
  } catch {
    // storage blocked or corrupt: keep defaults
  }
}

export function setSegments(next: SegmentState) {
  state = next;
  try {
    sessionStorage.setItem(STORAGE, JSON.stringify(next));
  } catch {
    // ignore
  }
  listeners.forEach((l) => l());
}

export function useSegments(): SegmentState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => {
      if (!loaded && typeof window !== "undefined") load();
      return state;
    },
    () => DEFAULT_SEGMENTS,
  );
}

/** A group is selected as a whole by its own key when it has no sub-categories (custom categories can be leafless). */
export const groupSelected = (g: SegmentGroup, checked: ReadonlySet<string>) =>
  g.leaves.length ? g.leaves.some((l) => checked.has(segKey(g.name, l))) : checked.has(g.name);

/** Segments one country is estimated by: the ticked options of each chosen type, crossed in the chosen order ("Public / Retail"). */
export function segmentLabels(s: SegmentState, types: string[]): string[] {
  const names = types.flatMap((t) => (t === CUSTOM ? s.groups.filter((g) => g.custom).map((g) => g.name) : [t]));
  const ck = new Set(s.checked);
  const lists = names.flatMap((n) => {
    const g = s.groups.find((x) => x.name === n);
    const l = !g ? [] : g.leaves.length ? g.leaves.filter((x) => ck.has(segKey(g.name, x))) : ck.has(g.name) ? [g.name] : [];
    return l.length ? [l] : [];
  });
  return lists.reduce<string[]>((acc, l, i) => (i ? acc.flatMap((a) => l.map((x) => `${a}: ${x}`)) : l), []);
}
