import type { InboxItem } from "@/lib/landing-config";

const ITEM_KEY = "athena-owner-submission";
const FRESH_KEY = "athena-owner-submission-fresh";
const DECISIONS_KEY = "athena-owner-decisions";
const DECISION_KEY = "athena-co-owner-decision-fresh";
const MARKS_KEY = "athena-flow-marks";

export type FlowMark = "assigned" | "submitted";

export type TrackedSubmission = InboxItem & { decision?: "approved" | "rejected" };

export function saveOwnerSubmission(input: { forecastId: string; product: string }): TrackedSubmission {
  const item: InboxItem = {
    id: `submitted-${input.forecastId}`,
    name: input.product,
    detail: "Co-owner submission · ready for the Forecast Owner",
    from: "Dr. Gaurav Verma",
    type: "Submission",
    due: "18 Dec",
    submittedOn: "8 Dec",
    status: "in-review",
    action: "review-submission",
    product: input.product,
    market: "Global",
    cycle: "Q4 2026",
    views: ["portfolio"],
    href: `/forecast/${input.forecastId}/outputs`,
    assumptions: [],
  };
  sessionStorage.setItem(ITEM_KEY, JSON.stringify(item));
  sessionStorage.setItem(FRESH_KEY, "1");
  return item;
}

export function readOwnerSubmission(): TrackedSubmission | null {
  try {
    const raw = sessionStorage.getItem(ITEM_KEY);
    return raw ? (JSON.parse(raw) as TrackedSubmission) : null;
  } catch {
    return null;
  }
}

/** Clears owner decisions and the latest submission so the inbox returns to Review Submission. */
export function clearOwnerFlow() {
  sessionStorage.removeItem(ITEM_KEY);
  sessionStorage.removeItem(FRESH_KEY);
  sessionStorage.removeItem(DECISIONS_KEY);
  sessionStorage.removeItem(DECISION_KEY);
  sessionStorage.removeItem(MARKS_KEY);
}

export function readFlowMarks(): Record<string, FlowMark> {
  if (typeof sessionStorage === "undefined") return {};
  try {
    const raw = sessionStorage.getItem(MARKS_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, FlowMark>) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function recordFlowMark(mark: FlowMark, item: { id: string; product: string }) {
  const marks = readFlowMarks();
  marks[item.id] = mark;
  marks[item.product] = mark;
  sessionStorage.setItem(MARKS_KEY, JSON.stringify(marks));
}

export function readDecisions(): TrackedSubmission[] {
  try {
    const raw = sessionStorage.getItem(DECISIONS_KEY);
    const parsed = raw ? (JSON.parse(raw) as TrackedSubmission[]) : [];
    return Array.isArray(parsed) ? parsed.filter((item) => item.decision === "approved" || item.decision === "rejected") : [];
  } catch {
    return [];
  }
}

export function recordOwnerDecision(decision: "approved" | "rejected", item: InboxItem): TrackedSubmission {
  const next: TrackedSubmission = { ...item, decision };
  const rest = readDecisions().filter((row) => row.product !== item.product && row.id !== item.id);
  sessionStorage.setItem(DECISIONS_KEY, JSON.stringify([next, ...rest]));
  sessionStorage.setItem(DECISION_KEY, item.product);
  const pending = readOwnerSubmission();
  if (pending && (pending.product === item.product || pending.id === item.id)) {
    sessionStorage.setItem(ITEM_KEY, JSON.stringify({ ...pending, decision }));
  }
  return next;
}

export function ownerInboxItem(item: TrackedSubmission): InboxItem {
  if (item.decision === "approved") {
    return { ...item, type: "Decision", detail: "Approved by Forecast Owner", status: "approved", action: "open-forecast" };
  }
  if (item.decision === "rejected") {
    return { ...item, type: "Decision", detail: "Rejected by Forecast Owner", status: "rejected", action: "open-forecast" };
  }
  return item;
}

export function coOwnerInboxItem(item: TrackedSubmission): InboxItem | null {
  if (item.decision === "approved") {
    return {
      ...item,
      id: `co-${item.id}`,
      detail: "Approved by Forecast Owner",
      from: "Nalina Sen",
      type: "Decision",
      status: "approved",
      action: "open-forecast",
      views: ["mine", "submission"],
    };
  }
  if (item.decision === "rejected") {
    return {
      ...item,
      id: `co-${item.id}`,
      detail: "Rejected by Forecast Owner",
      from: "Nalina Sen",
      type: "Decision",
      status: "rejected",
      action: "edit-forecast",
      views: ["mine", "submission"],
    };
  }
  return null;
}

export function consumeCoOwnerDecision(): string | null {
  if (typeof sessionStorage === "undefined") return null;
  const product = sessionStorage.getItem(DECISION_KEY);
  if (!product) return null;
  sessionStorage.removeItem(DECISION_KEY);
  return product;
}

/** Returns the submission once, just after Review & submit, so the dashboard can announce it. */
export function consumeFreshOwnerSubmission(): InboxItem | null {
  if (typeof sessionStorage === "undefined" || sessionStorage.getItem(FRESH_KEY) !== "1") return null;
  sessionStorage.removeItem(FRESH_KEY);
  return readOwnerSubmission();
}
