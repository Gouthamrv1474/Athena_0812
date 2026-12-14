"use client";

import { useSyncExternalStore } from "react";

/** Market-segmentation selection, shared by the Market & Channel setup page and every screen that lists segments. */
export type SegmentGroup = { name: string; leaves: string[]; custom?: boolean };
export type SegmentState = { groups: SegmentGroup[]; checked: string[] };

export const segKey = (group: string, leaf: string) => `${group} - ${leaf}`;

export const DEFAULT_SEGMENTS: SegmentState = {
  groups: [
    { name: "Product Type", leaves: ["Retail", "Hospital"] },
    { name: "Payer", leaves: ["Public", "Private", "Medicare", "Medicaid"] },
    { name: "Procurement", leaves: ["Tender", "Non - Tender"] },
    { name: "Channel", leaves: ["Retail pharmacy", "Hospital"] },
    { name: "Molecule", leaves: ["Semaglutide"] },
  ],
  checked: ["Product Type - Retail", "Product Type - Hospital", "Payer - Public", "Payer - Private", "Payer - Medicare", "Payer - Medicaid"],
};

const STORAGE = "athena-segments-v4";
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
