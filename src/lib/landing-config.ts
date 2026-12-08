// Persona configuration for the Forecast Portfolio landing page.
// One page reads this config. Figures and requests are illustrative demo data.

import type { PersonaSlug } from "@/lib/persona-data";
import type { Scope } from "@/lib/kpi-portfolio-data";

export type LandingPersonaId = "owner" | "co-owner" | "country";

export type LandingActionId =
  | "create-forecast"
  | "review-forecasts"
  | "export"
  | "accept-assign"
  | "open-forecast"
  | "review-submission"
  | "approve"
  | "reject"
  | "request-changes"
  | "generate-forecast"
  | "continue-forecast"
  | "review-assumptions"
  | "edit-forecast"
  | "submit-for-approval"
  | "validate-assumptions"
  | "challenge-assumptions"
  | "provide-feedback"
  | "submit-validation";

export type InboxStatus =
  | "requested"
  | "in-review"
  | "assigned"
  | "generating"
  | "draft"
  | "ready"
  | "returned"
  | "pending-validation"
  | "challenged"
  | "feedback"
  | "validated"
  | "approved"
  | "rejected";

export type ActionTone = "gold" | "navy" | "outline";

export type LandingColumnId =
  | "item"
  | "from"
  | "type"
  | "due"
  | "status"
  | "markets"
  | "country"
  | "submitted";

export type LandingTab = {
  id: string;
  label: string;
  /** Financial breakdown the tab shows underneath the inbox. */
  scope: Scope;
};

export type LandingFilterId = "product" | "status" | "market" | "cycle";

export type KpiTone = "navy" | "gold" | "amber" | "emerald";

export type LandingKpi = {
  id: string;
  label: string;
  value: string;
  note: string;
  tone: KpiTone;
};

export type AssumptionDraft = {
  id: string;
  name: string;
  existing: string;
  proposed: string;
  status: "Pending" | "Challenged" | "Validated";
  comment: string;
  challenge: string;
};

export type InboxItem = {
  id: string;
  name: string;
  detail: string;
  from: string;
  type: string;
  due: string;
  submittedOn: string;
  status: InboxStatus;
  action: LandingActionId;
  product: string;
  market: string;
  cycle: string;
  /** Tab ids this request belongs to. */
  views: string[];
  href?: string;
  assumptions: AssumptionDraft[];
};

export type LandingAction = {
  id: LandingActionId;
  label: string;
  tone: ActionTone;
  /** Personas allowed to run the action. Hiding the button is not the only check. */
  allowed: LandingPersonaId[];
};

const OWNER: LandingPersonaId[] = ["owner"];
const CO_OWNER: LandingPersonaId[] = ["co-owner"];
const COUNTRY: LandingPersonaId[] = ["country"];

export const LANDING_ACTIONS: Record<LandingActionId, LandingAction> = {
  "create-forecast": { id: "create-forecast", label: "Create new forecast", tone: "gold", allowed: OWNER },
  "review-forecasts": { id: "review-forecasts", label: "Review existing forecasts", tone: "outline", allowed: OWNER },
  export: { id: "export", label: "Export", tone: "outline", allowed: OWNER },
  "accept-assign": { id: "accept-assign", label: "Accept & Assign", tone: "gold", allowed: OWNER },
  "open-forecast": { id: "open-forecast", label: "Open Forecast", tone: "navy", allowed: [...OWNER, ...CO_OWNER] },
  "review-submission": { id: "review-submission", label: "Review Submission", tone: "navy", allowed: OWNER },
  approve: { id: "approve", label: "Approve", tone: "gold", allowed: OWNER },
  reject: { id: "reject", label: "Reject", tone: "outline", allowed: OWNER },
  "request-changes": { id: "request-changes", label: "Request Changes", tone: "outline", allowed: [...OWNER, ...COUNTRY] },
  "generate-forecast": { id: "generate-forecast", label: "Generate Forecast", tone: "gold", allowed: CO_OWNER },
  "continue-forecast": { id: "continue-forecast", label: "Continue Forecast", tone: "navy", allowed: CO_OWNER },
  "review-assumptions": { id: "review-assumptions", label: "Review Assumptions", tone: "navy", allowed: [...CO_OWNER, ...COUNTRY] },
  "edit-forecast": { id: "edit-forecast", label: "Edit Forecast", tone: "outline", allowed: CO_OWNER },
  "submit-for-approval": { id: "submit-for-approval", label: "Submit for Approval", tone: "gold", allowed: CO_OWNER },
  "validate-assumptions": { id: "validate-assumptions", label: "Validate Assumptions", tone: "gold", allowed: COUNTRY },
  "challenge-assumptions": { id: "challenge-assumptions", label: "Challenge Assumptions", tone: "outline", allowed: COUNTRY },
  "provide-feedback": { id: "provide-feedback", label: "Provide Feedback", tone: "outline", allowed: COUNTRY },
  "submit-validation": { id: "submit-validation", label: "Submit Validation", tone: "navy", allowed: COUNTRY },
};

export function canPerform(persona: LandingPersonaId, action: LandingActionId) {
  return LANDING_ACTIONS[action].allowed.includes(persona);
}

export function landingAction(action: LandingActionId) {
  return LANDING_ACTIONS[action];
}

export const STATUS_LABEL: Record<InboxStatus, string> = {
  requested: "Requested",
  "in-review": "In review",
  assigned: "Assigned",
  generating: "Generating",
  draft: "Draft",
  ready: "Ready to submit",
  returned: "Returned",
  "pending-validation": "Pending validation",
  challenged: "Challenged",
  feedback: "Feedback requested",
  validated: "Validated",
  approved: "Approved",
  rejected: "Rejected",
};

const shareAssumptions = (proposed: string, status: AssumptionDraft["status"]): AssumptionDraft[] => [
  { id: "share", name: "Sandoz share", existing: "50%", proposed, status, comment: "", challenge: "" },
  { id: "growth", name: "Market growth", existing: "4%", proposed: "5%", status: "Pending", comment: "", challenge: "" },
  { id: "price", name: "List price discount", existing: "40%", proposed: "41%", status: "Pending", comment: "", challenge: "" },
];

const OWNER_ITEMS: InboxItem[] = [
  {
    id: "own-sema",
    name: "SDZ-Semaglutide",
    detail: "GLP-1 · 7 markets requested",
    from: "Thomas Richter (BD)",
    type: "New request",
    due: "10 Dec",
    submittedOn: "2 Dec",
    status: "requested",
    action: "accept-assign",
    product: "SDZ-Semaglutide",
    market: "Global",
    cycle: "Q4 2026",
    views: ["portfolio", "region"],
    assumptions: shareAssumptions("70%", "Pending"),
  },
  {
    id: "own-rani",
    name: "SDZ-Ranibizumab",
    detail: "Biosimilar · via SANITY",
    from: "SANITY",
    type: "New request",
    due: "15 Dec",
    submittedOn: "4 Dec",
    status: "requested",
    action: "accept-assign",
    product: "SDZ-Ranibizumab",
    market: "Europe",
    cycle: "Q4 2026",
    views: ["portfolio", "region"],
    assumptions: shareAssumptions("62%", "Pending"),
  },
  {
    id: "own-uste",
    name: "SDZ-Ustekinumab",
    detail: "V1.2 · reviewed by Region",
    from: "Marcus Lindner",
    type: "Approval",
    due: "14 Nov",
    submittedOn: "8 Nov",
    status: "in-review",
    action: "review-submission",
    product: "SDZ-Ustekinumab",
    market: "Germany",
    cycle: "Q4 2026",
    views: ["portfolio", "country", "region"],
    href: "/forecast/sdz-ustekinumab/scope",
    assumptions: shareAssumptions("42%", "Validated"),
  },
  {
    id: "own-deno",
    name: "SDZ-Denosumab",
    detail: "Co-owner submission · country validation in",
    from: "Dr. Gaurav Verma",
    type: "Submission",
    due: "18 Dec",
    submittedOn: "11 Dec",
    status: "in-review",
    action: "review-submission",
    product: "SDZ-Denosumab",
    market: "France",
    cycle: "Q4 2026",
    views: ["portfolio", "country"],
    href: "/forecast/sdz-denosumab/scope",
    assumptions: shareAssumptions("46%", "Challenged"),
  },
];

const CO_OWNER_ITEMS: InboxItem[] = [
  {
    id: "co-sema",
    name: "SDZ-Semaglutide",
    detail: "GLP-1 · 7 markets",
    from: "Nalina Sen",
    type: "Assigned",
    due: "10 Dec",
    submittedOn: "3 Dec",
    status: "assigned",
    action: "generate-forecast",
    product: "SDZ-Semaglutide",
    market: "Global",
    cycle: "Q4 2026",
    views: ["mine", "markets"],
    assumptions: shareAssumptions("50%", "Pending"),
  },
  {
    id: "co-rani",
    name: "SDZ-Ranibizumab",
    detail: "Biosimilar · Europe",
    from: "Nalina Sen",
    type: "In progress",
    due: "15 Dec",
    submittedOn: "5 Dec",
    status: "generating",
    action: "continue-forecast",
    product: "SDZ-Ranibizumab",
    market: "Europe",
    cycle: "Q4 2026",
    views: ["mine", "markets"],
    assumptions: shareAssumptions("55%", "Pending"),
  },
  {
    id: "co-aflib",
    name: "SDZ-Aflibercept",
    detail: "Draft · assumptions complete",
    from: "Nalina Sen",
    type: "Draft",
    due: "12 Dec",
    submittedOn: "6 Dec",
    status: "ready",
    action: "submit-for-approval",
    product: "SDZ-Aflibercept",
    market: "United Kingdom",
    cycle: "Q4 2026",
    views: ["mine", "submission"],
    href: "/forecast/sdz-aflibercept/scope",
    assumptions: shareAssumptions("48%", "Pending"),
  },
  {
    id: "co-dapto",
    name: "SDZ-Daptomycin",
    detail: "Returned by Forecast Owner",
    from: "Nalina Sen",
    type: "Rework",
    due: "20 Dec",
    submittedOn: "9 Dec",
    status: "returned",
    action: "edit-forecast",
    product: "SDZ-Daptomycin",
    market: "Germany",
    cycle: "Q4 2026",
    views: ["mine", "markets", "submission"],
    href: "/forecast/sdz-daptomycin/scope",
    assumptions: shareAssumptions("38%", "Challenged"),
  },
  {
    id: "co-eda",
    name: "SDZ-Edaravone",
    detail: "Approved by Forecast Owner",
    from: "Nalina Sen",
    type: "Decision",
    due: "18 Dec",
    submittedOn: "8 Dec",
    status: "approved",
    action: "open-forecast",
    product: "SDZ-Edaravone",
    market: "Global",
    cycle: "Q4 2026",
    views: ["mine", "submission"],
    href: "/forecast/sdz-edaravone/scope",
    assumptions: shareAssumptions("44%", "Validated"),
  },
  {
    id: "co-lira",
    name: "SDZ-Liraglutide",
    detail: "Rejected by Forecast Owner",
    from: "Nalina Sen",
    type: "Decision",
    due: "18 Dec",
    submittedOn: "8 Dec",
    status: "rejected",
    action: "edit-forecast",
    product: "SDZ-Liraglutide",
    market: "Germany",
    cycle: "Q4 2026",
    views: ["mine", "submission"],
    href: "/forecast/sdz-liraglutide/scope",
    assumptions: shareAssumptions("36%", "Challenged"),
  },
];

const COUNTRY_ITEMS: InboxItem[] = [
  {
    id: "cty-uste",
    name: "SDZ-Ustekinumab",
    detail: "Immunology · generated by Co-owner",
    from: "Dr. Gaurav Verma",
    type: "Validation",
    due: "14 Nov",
    submittedOn: "8 Nov",
    status: "pending-validation",
    action: "review-assumptions",
    product: "SDZ-Ustekinumab",
    market: "Germany",
    cycle: "Q4 2026",
    views: ["countries", "pending"],
    href: "/forecast/sdz-ustekinumab/scope",
    assumptions: shareAssumptions("42%", "Pending"),
  },
  {
    id: "cty-deno",
    name: "SDZ-Denosumab",
    detail: "Bone health · share challenged",
    from: "Dr. Gaurav Verma",
    type: "Challenge",
    due: "18 Dec",
    submittedOn: "11 Dec",
    status: "challenged",
    action: "challenge-assumptions",
    product: "SDZ-Denosumab",
    market: "France",
    cycle: "Q4 2026",
    views: ["countries", "pending"],
    href: "/forecast/sdz-denosumab/scope",
    assumptions: [
      { id: "share", name: "Sandoz share", existing: "50%", proposed: "46%", status: "Challenged", comment: "Tender timing is later than the global case.", challenge: "Local analogue supports 46%, not 50%." },
      { id: "growth", name: "Market growth", existing: "4%", proposed: "4%", status: "Pending", comment: "", challenge: "" },
    ],
  },
  {
    id: "cty-edar",
    name: "SDZ-Edaravone",
    detail: "Clarification requested",
    from: "Dr. Gaurav Verma",
    type: "Feedback",
    due: "22 Dec",
    submittedOn: "12 Dec",
    status: "feedback",
    action: "provide-feedback",
    product: "SDZ-Edaravone",
    market: "Germany",
    cycle: "Q4 2026",
    views: ["countries", "pending"],
    href: "/forecast/sdz-edaravone/scope",
    assumptions: shareAssumptions("36%", "Pending"),
  },
  {
    id: "cty-lira",
    name: "SDZ-Liraglutide",
    detail: "Country inputs confirmed",
    from: "Dr. Gaurav Verma",
    type: "Validated",
    due: "9 Dec",
    submittedOn: "1 Dec",
    status: "validated",
    action: "submit-validation",
    product: "SDZ-Liraglutide",
    market: "Germany",
    cycle: "Q4 2026",
    views: ["countries", "validated"],
    href: "/forecast/sdz-liraglutide/scope",
    assumptions: shareAssumptions("44%", "Validated"),
  },
];

export const LANDING_INBOX: Record<LandingPersonaId, InboxItem[]> = {
  owner: OWNER_ITEMS,
  "co-owner": CO_OWNER_ITEMS,
  country: COUNTRY_ITEMS,
};

export type LandingPersonaConfig = {
  id: LandingPersonaId;
  personaSlug: PersonaSlug;
  /** Label shown on the home-page profile when this landing persona is active. */
  roleLabel: string;
  eyebrow: string;
  title: string;
  description: string;
  headerActions: LandingActionId[];
  inboxTitle: string;
  inboxDescription: string;
  inboxBadge: string;
  columns: { id: LandingColumnId; label: string }[];
  tabs: LandingTab[];
  filters: { id: LandingFilterId; label: string }[];
  kpis: LandingKpi[];
};

export const LANDING_PERSONAS: Record<LandingPersonaId, LandingPersonaConfig> = {
  owner: {
    id: "owner",
    personaSlug: "accountable",
    roleLabel: "Forecast Owner",
    eyebrow: "BD / PM / Launch Management",
    title: "Forecast portfolio",
    description: "Manage forecast requests, oversee submissions, and monitor forecast progress across the portfolio.",
    headerActions: ["export", "review-forecasts", "create-forecast"],
    inboxTitle: "Waiting on me",
    inboxDescription: "Forecast requests and approvals that need your action.",
    inboxBadge: "New · Request inbox",
    columns: [
      { id: "item", label: "Item" },
      { id: "from", label: "From" },
      { id: "type", label: "Type" },
      { id: "due", label: "Due" },
      { id: "status", label: "Status" },
    ],
    tabs: [
      { id: "portfolio", label: "Portfolio", scope: "portfolio" },
      { id: "country", label: "Country", scope: "country" },
      { id: "region", label: "Region", scope: "region" },
    ],
    filters: [
      { id: "status", label: "Status" },
      { id: "cycle", label: "Cycle" },
      { id: "market", label: "Country" },
    ],
    kpis: [
      { id: "total", label: "Total forecasts", value: "6", note: "In the Q4 2026 cycle", tone: "navy" },
      { id: "requests", label: "Pending requests", value: "2", note: "From BD / PM", tone: "gold" },
      { id: "approval", label: "Awaiting approval", value: "2", note: "Submitted, not yet approved", tone: "amber" },
      { id: "approved", label: "Approved forecasts", value: "1", note: "Final owner approval", tone: "emerald" },
      { id: "progress", label: "In progress", value: "3", note: "With Co-owner or Country", tone: "navy" },
    ],
  },
  "co-owner": {
    id: "co-owner",
    personaSlug: "fc-coe",
    roleLabel: "Forecast Co-owner",
    eyebrow: "Forecast generation",
    title: "My Forecasts",
    description: "Generate assigned forecasts, manage forecast assumptions, and submit completed forecasts for approval.",
    headerActions: ["generate-forecast"],
    inboxTitle: "Waiting on me",
    inboxDescription: "Forecast requests assigned to you that require forecast generation or submission.",
    inboxBadge: "Assigned work",
    columns: [
      { id: "item", label: "Item" },
      { id: "markets", label: "Assigned markets" },
      { id: "from", label: "Requested by" },
      { id: "due", label: "Due" },
      { id: "status", label: "Status" },
    ],
    tabs: [
      { id: "mine", label: "My Forecasts", scope: "portfolio" },
      { id: "markets", label: "Assigned Markets", scope: "country" },
      { id: "submission", label: "Submission Status", scope: "region" },
    ],
    filters: [
      { id: "product", label: "Product" },
      { id: "market", label: "Market" },
      { id: "status", label: "Status" },
      { id: "cycle", label: "Cycle" },
    ],
    kpis: [
      { id: "assigned", label: "Assigned forecasts", value: "4", note: "From the Forecast Owner", tone: "navy" },
      { id: "pending", label: "Pending generation", value: "1", note: "Not started", tone: "gold" },
      { id: "drafts", label: "Draft forecasts", value: "1", note: "Still being generated", tone: "amber" },
      { id: "submitted", label: "Submitted for approval", value: "1", note: "Waiting on the Owner", tone: "navy" },
      { id: "returned", label: "Returned for changes", value: "1", note: "Needs an edit", tone: "gold" },
    ],
  },
  country: {
    id: "country",
    personaSlug: "country",
    roleLabel: "Country Team",
    eyebrow: "Country validation",
    title: "Country Forecast Review",
    description: "Review forecast assumptions, validate market inputs, and provide feedback for your assigned countries.",
    headerActions: ["review-assumptions"],
    inboxTitle: "Waiting on me",
    inboxDescription: "Forecasts requiring country-level assumption validation and feedback. Validation here is not final approval.",
    inboxBadge: "Country review",
    columns: [
      { id: "item", label: "Item" },
      { id: "country", label: "Country / market" },
      { id: "from", label: "Submitted by" },
      { id: "submitted", label: "Submitted" },
      { id: "due", label: "Due" },
      { id: "status", label: "Validation" },
    ],
    tabs: [
      { id: "countries", label: "My Countries", scope: "country" },
      { id: "pending", label: "Pending Validation", scope: "portfolio" },
      { id: "validated", label: "Validated Forecasts", scope: "region" },
    ],
    filters: [
      { id: "product", label: "Product" },
      { id: "market", label: "Country" },
      { id: "status", label: "Status" },
      { id: "cycle", label: "Cycle" },
    ],
    kpis: [
      { id: "assigned", label: "Assigned forecasts", value: "4", note: "Generated by the Co-owner", tone: "navy" },
      { id: "pending", label: "Pending validation", value: "2", note: "Not yet validated", tone: "gold" },
      { id: "validated", label: "Validated forecasts", value: "1", note: "Country sign-off only", tone: "emerald" },
      { id: "challenged", label: "Challenged assumptions", value: "1", note: "Needs a rationale", tone: "amber" },
      { id: "feedback", label: "Feedback requested", value: "1", note: "Clarification open", tone: "navy" },
    ],
  },
};

export const LANDING_PERSONA_IDS: LandingPersonaId[] = ["owner", "co-owner", "country"];

export function landingPersonaFromSlug(slug: string): LandingPersonaId | null {
  if (slug === "accountable") return "owner";
  if (slug === "fc-coe") return "co-owner";
  if (slug === "country") return "country";
  return null;
}

export function uniqueOptions(items: InboxItem[], key: "product" | "market" | "cycle" | "status") {
  return [...new Set(items.map((item) => (key === "status" ? item.status : item[key])))];
}
