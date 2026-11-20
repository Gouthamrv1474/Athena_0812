"use client";

import { useSyncExternalStore } from "react";

/** The two roles in Review, as people see them. */
export const REVIEWER_ROLE = "Regional team / Reviewer";
export const APPROVER_ROLE = "Global team / Approver";
export type ReviewIdentity = { actorId: string; name: string; title: string; role: typeof REVIEWER_ROLE | typeof APPROVER_ROLE };
const DEFAULT: ReviewIdentity = { actorId: "mariana", name: "Mariana Costa", title: "Country pricing", role: REVIEWER_ROLE };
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
export { REVIEW_STORAGE_KEY } from "./review-model.ts";
