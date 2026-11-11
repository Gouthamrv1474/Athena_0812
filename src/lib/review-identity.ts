"use client";

import { useSyncExternalStore } from "react";

export type ReviewIdentity = { actorId: string; name: string; title: string; role: "Reviewer" | "Forecast Approver" };
const DEFAULT: ReviewIdentity = { actorId: "mariana", name: "Mariana Costa", title: "Country pricing", role: "Reviewer" };
const INITIAL = JSON.stringify(DEFAULT);
let identity = INITIAL;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

export function setReviewIdentity(next: ReviewIdentity) {
  const serialized = JSON.stringify(next);
  if (identity === serialized) return;
  identity = serialized;
  listeners.forEach((listener) => listener());
}

export function useReviewIdentity(): ReviewIdentity {
  return JSON.parse(useSyncExternalStore(subscribe, () => identity, () => INITIAL));
}

/** localStorage key for the Review workspace state; Reset demo clears it. */
export const REVIEW_STORAGE_KEY = "athena-review-forecast-scope-v2";
