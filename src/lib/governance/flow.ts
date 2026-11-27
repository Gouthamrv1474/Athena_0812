// ATHENA forecast governance: the SME "Skeletal Flow" (Sandoz_Athena_Governance_Flow_v5.xlsx,
// Governance Flow.pdf) expressed as data. The diagram, the state machine and the task queues
// all read from this one file, so changing the flow means changing it here.

export type PhaseId = "initial" | "beforeL3" | "afterL3";

export const PHASES: Record<PhaseId, { label: string; short: string; blurb: string }> = {
  initial: { label: "1 · Initial — Create forecast", short: "Initial", blurb: "CCO creates the forecast; CoE generates it; Owner approves V1." },
  beforeL3: { label: "2 · Before L-3 — Update forecast", short: "Before L-3", blurb: "Centrally driven yearly / event-based update; Region input only when criteria are met and Global asks." },
  afterL3: { label: "3 · After L-3 — Update forecast", short: "After L-3", blurb: "Countries update assumptions; Region reviews; Global ⇄ Region handshake." },
};

export const PHASE_ORDER: PhaseId[] = ["initial", "beforeL3", "afterL3"];

// Lanes are platform roles, not organisational levels (decision 3).
export type RoleId =
  | "forecast-owner"
  | "coe"
  | "aor"
  | "region-input"
  | "country-lead"
  | "country-coleads"
  | "sanity";

export type RoleDef = {
  id: RoleId;
  label: string;
  short: string;
  description: string;
  /** Lane colour, matching the SME chart. */
  color: string;
  heldBy: Record<PhaseId, string>;
};

export const ROLES: Record<RoleId, RoleDef> = {
  "forecast-owner": {
    id: "forecast-owner",
    label: "Forecast Owner",
    short: "Forecast Owner",
    description:
      "A role, not a person; held by one or more people from Global (CCO). Holds consolidation and all views. Can negotiate a Country deadline. Stays with Global through the lifecycle (Region is the owner for regional Generics and AI BD projects).",
    color: "#084ab5",
    heldBy: { initial: "Global", beforeL3: "Global", afterL3: "Global" },
  },
  coe: {
    id: "coe",
    label: "CoE / Co-owners",
    short: "CoE / Co-owners",
    description: "Generate and update the forecast; technical QA; central baseline.",
    color: "#016c7d",
    heldBy: { initial: "Generate FC", beforeL3: "Update FC + QA", afterL3: "Baseline + validate / consolidate" },
  },
  aor: {
    id: "aor",
    label: "Assumption Reviewer",
    short: "Assumption Reviewer",
    description:
      "A role, not a person; one or more holders. Any assumption change from Region / Country goes to this role for review. Global can still challenge at every stage.",
    color: "#85442c",
    heldBy: { initial: "Global holders", beforeL3: "Global holders", afterL3: "Someone from Region (Global keeps right to challenge and edit)" },
  },
  "region-input": {
    id: "region-input",
    label: "Region Assumption Input / Editor",
    short: "Region Input / Editor",
    description: "Used only when Global asks for region input before L-3. No approval role.",
    color: "#dba138",
    heldBy: { initial: "Criteria based", beforeL3: "Criteria based", afterL3: "Not used (Region holds Assumption Reviewer instead)" },
  },
  "country-lead": {
    id: "country-lead",
    label: "Country Assumption Editor Lead",
    short: "Country Editor Lead",
    description: "Role created automatically when Countries are notified. Receives the local country copy and submits the Country team's assumptions to the Assumption Reviewer.",
    color: "#98d2fe",
    heldBy: { initial: "—", beforeL3: "Not used", afterL3: "Created automatically; submits to Region" },
  },
  "country-coleads": {
    id: "country-coleads",
    label: "Country Assumption Editor Co-leads",
    short: "Country Co-leads",
    description: "Record SME inputs and edit assumptions in the local country copy. Who may submit to the Assumption Reviewer is open (Q8).",
    color: "#ddcdbe",
    heldBy: { initial: "—", beforeL3: "Not used", afterL3: "SME inputs; edit local copy" },
  },
  sanity: {
    id: "sanity",
    label: "SANITY (storage)",
    short: "SANITY (storage)",
    description: "Storage: only final versions (Vn, Vn+1) and their scenarios (baseline, upside, downside) are pushed here. Drafts and intermediate files stay in Athena.",
    color: "#b8bcc8",
    heldBy: { initial: "Final versions only", beforeL3: "Final versions only", afterL3: "Final versions only" },
  },
};

/** Text colour that meets the Sandoz accessible pairings on each lane colour. */
const DARK_INK = new Set<RoleId>(["region-input", "country-lead", "country-coleads", "sanity"]);
export const inkFor = (role: RoleId) => (DARK_INK.has(role) ? "#00245e" : "#ffffff");

export const LANE_ORDER: RoleId[] = [
  "forecast-owner",
  "coe",
  "aor",
  "region-input",
  "country-lead",
  "country-coleads",
  "sanity",
];

// Who is sitting at the keyboard. Personas map to the platform roles they hold; the Country
// persona is split into Editor Lead and Co-lead so the Q8 push-button rule can be demonstrated.
export type ActorId =
  | "accountable"
  | "fc-coe"
  | "region"
  | "country"
  | "country-colead"
  | "stakeholders"
  | "governance"
  | "audience";

export function rolesFor(actor: ActorId, lifecycle: PhaseId): RoleId[] {
  switch (actor) {
    case "accountable":
      return lifecycle === "afterL3" ? ["forecast-owner"] : ["forecast-owner", "aor"];
    case "fc-coe":
      return ["coe"];
    case "region":
      return lifecycle === "afterL3" ? ["aor", "region-input"] : ["region-input"];
    case "country":
      return ["country-lead"];
    case "country-colead":
      return ["country-coleads"];
    default:
      return [];
  }
}

export type StepKind = "task" | "decision" | "optional" | "system" | "event";

export type StepAction = {
  id: string;
  label: string;
  to: string | "end";
  tone?: "primary" | "reject" | "neutral";
  note?: { label: string; required?: boolean };
};

export type FlowStep = {
  id: string;
  phase: PhaseId;
  role: RoleId;
  /** Column in the swimlane diagram. */
  col: number;
  label: string;
  detail: string;
  kind: StepKind;
  actions: StepAction[];
  /** Other actors authorised to act on this step (e.g. authorised update requests). */
  also?: ActorId[];
  /** Open query shown on the step (see open-queries.ts). */
  openQuery?: string;
  /** What an automatic (system) step does: push the final version to SANITY (publish), store it there (archive), or notify Countries. */
  effect?: "publish" | "archive" | "notify";
};

const NOTE_RATIONALE = { label: "Rationale", required: true };

export const STEPS: FlowStep[] = [
  // ---- 1 · INITIAL ----
  { id: "I1", phase: "initial", role: "forecast-owner", col: 0, label: "Submit create-FC request", detail: "Primary: CCO team member; sets scope. BD & Licensing and Launch / Project Managers raise requests via SANITY; BD / PM may also initiate. The Forecast Owner confirms scope.", kind: "task", actions: [{ id: "next", label: "Submit create-FC request", to: "I2", tone: "primary" }] },
  { id: "I2", phase: "initial", role: "forecast-owner", col: 1, label: "Assign Owner & Co-owner", detail: "CCO assigns CoE; primary + bulk-up.", kind: "task", actions: [{ id: "next", label: "Assign roles", to: "I3", tone: "primary", note: { label: "Owner & Co-owner (primary + bulk-up)", required: true } }] },
  { id: "I3", phase: "initial", role: "coe", col: 1, label: "Assess gaps", detail: "Data + analogs; select method. Data and analogs come from SANITY / Platform, the Launch Performance Library and the Catalogue.", kind: "task", actions: [{ id: "next", label: "Gaps assessed", to: "I4", tone: "primary" }] },
  { id: "I4", phase: "initial", role: "coe", col: 2, label: "Generate FC", detail: "Ranges + QA; SMEs if needed.", kind: "task", actions: [{ id: "next", label: "Send for Owner review", to: "I5", tone: "primary" }] },
  { id: "I5", phase: "initial", role: "forecast-owner", col: 3, label: "Owner review", detail: "Strategic fit; scenarios picked.", kind: "task", actions: [{ id: "next", label: "Move to decision", to: "I6", tone: "primary" }] },
  {
    id: "I6", phase: "initial", role: "forecast-owner", col: 4, label: "Owner decision", detail: "Approve / reject; edit + mark final.", kind: "decision",
    actions: [
      { id: "approve", label: "Approve & mark final", to: "I7", tone: "primary" },
      { id: "reject", label: "Reject → revise", to: "I3", tone: "reject", note: NOTE_RATIONALE },
    ],
  },
  { id: "I7", phase: "initial", role: "forecast-owner", col: 5, label: "V1 pushed to SANITY", detail: "Final FCs only along with picked scenarios; becomes Source of Truth (SoT, read-only). Automatic once marked final. Drafts stay in Athena.", kind: "system", effect: "publish", actions: [{ id: "auto", label: "Publish V1", to: "I7a" }] },
  { id: "I7a", phase: "initial", role: "sanity", col: 5, label: "V1 stored in SANITY", detail: "SANITY (storage) holds only final versions (V1, Vn+1) along with the picked scenarios (baseline, upside, downside). Drafts stay in Athena. Automatic.", kind: "system", effect: "archive", actions: [{ id: "auto", label: "Archive V1", to: "end" }] },
  { id: "I8", phase: "initial", role: "region-input", col: 2, label: "Region assumption input", detail: "Criteria based, when Global asks; no approval rights. Global asks Regions where regional structures exist; for the US and Canada it asks the Country directly.", kind: "optional", actions: [], openQuery: undefined },

  // ---- 2 · BEFORE L-3 ----
  { id: "B1", phase: "beforeL3", role: "forecast-owner", col: 0, label: "FC update request", detail: "Yearly or event based. Raised in Athena by a Requestor (CCO Platform, Region, BD&L, Launch / Project Manager).", kind: "task", also: ["stakeholders", "region"], actions: [{ id: "next", label: "Submit update request", to: "B2", tone: "primary" }] },
  {
    id: "B2", phase: "beforeL3", role: "forecast-owner", col: 1, label: "Update?", detail: "The Forecast Owner decides whether the forecast needs an update.", kind: "decision",
    actions: [
      { id: "yes", label: "Yes — update", to: "B4", tone: "primary" },
      { id: "no", label: "No — confirm as is", to: "B3", tone: "neutral" },
    ],
  },
  { id: "B3", phase: "beforeL3", role: "forecast-owner", col: 2, label: "Confirm as is", detail: "No update; reason recorded.", kind: "task", actions: [{ id: "next", label: "Confirm as is", to: "end", tone: "primary", note: { label: "Reason for no update", required: true } }] },
  { id: "B4", phase: "beforeL3", role: "coe", col: 1, label: "Update FC", detail: "Co-owner updates; informs Owner.", kind: "task", actions: [{ id: "next", label: "Updated — run QA", to: "B5", tone: "primary" }] },
  { id: "B5", phase: "beforeL3", role: "coe", col: 2, label: "Technical QA", detail: "Consolidates; re-runs scenarios.", kind: "task", actions: [{ id: "next", label: "QA complete", to: "B6", tone: "primary" }] },
  { id: "B6", phase: "beforeL3", role: "forecast-owner", col: 3, label: "Owner review", detail: "Scenarios picked; regions if needed.", kind: "task", actions: [{ id: "next", label: "Move to decision", to: "B7", tone: "primary" }] },
  {
    id: "B7", phase: "beforeL3", role: "forecast-owner", col: 4, label: "Owner decision", detail: "Approve / reject; edit + mark final.", kind: "decision",
    actions: [
      { id: "approve", label: "Approve & mark final", to: "B8", tone: "primary" },
      { id: "reject", label: "Reject → revise", to: "B4", tone: "reject", note: NOTE_RATIONALE },
    ],
  },
  { id: "B8", phase: "beforeL3", role: "forecast-owner", col: 5, label: "Vn+1 pushed to SANITY", detail: "Final FCs only along with picked scenarios; becomes Source of Truth (SoT, read-only). Automatic once marked final. Drafts stay in Athena.", kind: "system", effect: "publish", actions: [{ id: "auto", label: "Publish Vn+1", to: "B8a" }] },
  { id: "B8a", phase: "beforeL3", role: "sanity", col: 5, label: "Vn+1 stored in SANITY", detail: "SANITY (storage) holds only final versions (Vn, Vn+1) along with the picked scenarios. Drafts stay in Athena. Automatic.", kind: "system", effect: "archive", actions: [{ id: "auto", label: "Archive Vn+1", to: "end" }] },
  { id: "B4a", phase: "beforeL3", role: "region-input", col: 1, label: "Region assumption input", detail: "Criteria based, when Global asks; no approval rights. Region involvement as Assumption Reviewer begins after L-3.", kind: "optional", actions: [] },

  // ---- 3 · AFTER L-3 ----
  { id: "A0", phase: "afterL3", role: "aor", col: 0, label: "Assumption Reviewer passes to Region", detail: "Role moves from Global to someone from Region at L-3; Global can still challenge.", kind: "event", actions: [] },
  { id: "A1", phase: "afterL3", role: "forecast-owner", col: 0, label: "FC update request", detail: "Yearly or on event. Exceptional: BD / PM may also initiate the FC request.", kind: "task", also: ["stakeholders", "region"], actions: [{ id: "next", label: "Submit update request", to: "A2", tone: "primary" }] },
  {
    id: "A2", phase: "afterL3", role: "forecast-owner", col: 1, label: "Update?", detail: "The Forecast Owner decides whether the forecast needs an update.", kind: "decision",
    actions: [
      { id: "yes", label: "Yes — update", to: "A4", tone: "primary" },
      { id: "no", label: "No — confirm as is", to: "A3", tone: "neutral" },
    ],
  },
  { id: "A3", phase: "afterL3", role: "forecast-owner", col: 2, label: "Confirm as is", detail: "No update; reason recorded.", kind: "task", actions: [{ id: "next", label: "Confirm as is", to: "end", tone: "primary", note: { label: "Reason for no update", required: true } }] },
  { id: "A4", phase: "afterL3", role: "coe", col: 1, label: "Central baseline", detail: "CoE sets the starting point (current Vn). Regions and Countries are then notified automatically.", kind: "task", actions: [{ id: "next", label: "Baseline set", to: "A4a", tone: "primary" }] },
  { id: "A4a", phase: "afterL3", role: "coe", col: 3, label: "Notify Countries", detail: "Automatic. Athena notifies the Countries in scope, creates the Country Assumption Editor Lead role and a Country-team-specific local copy (all changes are auto-saved until submission). Global shares the forecast and the assumptions needed.", kind: "system", effect: "notify", actions: [{ id: "auto", label: "Notify Countries", to: "A5" }] },
  { id: "A5", phase: "afterL3", role: "aor", col: 4, label: "Regional review / updates", detail: "The Regional team assesses the impact of the update on its markets. Region is the first point of contact for Countries; Global shares the forecast and the assumptions needed.", kind: "task", actions: [{ id: "next", label: "Impact assessed", to: "A6", tone: "primary" }] },
  {
    id: "A6", phase: "afterL3", role: "aor", col: 5, label: "Country input required?", detail: "The Regional team decides whether Country input is needed. Yes: Region requests it from the Country team(s) and they input or refine assumptions by the agreed date. No: the update goes straight to technical QA.", kind: "decision",
    actions: [
      { id: "yes", label: "Yes — request Country input", to: "A7", tone: "primary" },
      { id: "no", label: "No — straight to technical QA", to: "A10", tone: "neutral" },
    ],
  },
  { id: "A7", phase: "afterL3", role: "country-coleads", col: 6, label: "Country Team inputs / refines assumptions", detail: "Country team records which SMEs were consulted and their input. The Requestor proposes the due date; the Forecast Owner may negotiate or override it (project-specific deadline; the annual planning deadline may be set by the Forecast Owner). Automated reminders go out at D-3, D-2 and D-1; if nothing is received by the due date, a D+1 escalation notification goes to the designated stakeholder and the missed deadline is recorded for the audit trail.", kind: "task", also: ["country"], actions: [{ id: "next", label: "SME inputs recorded", to: "A8", tone: "primary" }] },
  { id: "A8", phase: "afterL3", role: "country-coleads", col: 7, label: "Push assumptions to Assumption Reviewer", detail: "Country Team inputs / refines assumptions in the local country copy (SMEs consulted; auto-saved until submission; versions and scenarios can be compared at any time), then pushes them to the Assumption Reviewer. Today the Editor Lead pushes; the Country group model, where any member can push, follows after M1.", kind: "task", also: ["country"], actions: [{ id: "next", label: "Submit to Region", to: "A9", tone: "primary" }] },
  {
    id: "A9", phase: "afterL3", role: "aor", col: 8, label: "Assumption review with threshold check", detail: "Assumption Reviewer (Region holder) accepts / rejects. A percentage-based threshold check applies at the assumption review in every phase: changes under the threshold are approved automatically, changes over it need approval. The percentage is a configurable setting. Rejected inputs go back for revision; Global can still challenge.", kind: "decision",
    actions: [
      { id: "accept", label: "Accept", to: "A10", tone: "primary" },
      { id: "reject", label: "Reject → revise", to: "A8", tone: "reject", note: NOTE_RATIONALE },
    ],
  },
  { id: "A10", phase: "afterL3", role: "coe", col: 9, label: "Technical QA", detail: "CoE validates inputs; consolidates.", kind: "task", actions: [{ id: "next", label: "QA complete", to: "A11", tone: "primary" }] },
  { id: "A11", phase: "afterL3", role: "forecast-owner", col: 10, label: "Global confirms", detail: "Forecast Owner reviews the consolidated view; may challenge / edit. Alignment is required: both sides confirm, with a rationale.", kind: "task", openQuery: undefined, actions: [] },
  { id: "A12", phase: "afterL3", role: "aor", col: 10, label: "Region confirms", detail: "Assumption Reviewer: two-button handshake + rationale. Alignment itself stays offline for now; platform-supported alignment later. A common Global and Regional baseline is maintained.", kind: "task", actions: [] },
  { id: "A12a", phase: "afterL3", role: "forecast-owner", col: 11, label: "Vn+1 pushed to SANITY", detail: "Final version only, along with the finalised scenarios; becomes Source of Truth (SoT). Automatic once both sides confirm. Drafts stay in Athena.", kind: "system", effect: "publish", actions: [{ id: "auto", label: "Publish Vn+1", to: "A13" }] },
  { id: "A13", phase: "afterL3", role: "forecast-owner", col: 12, label: "Notify Region & Countries", detail: "Notify relevant stakeholders (Global, Countries, Regions, BD / PM): final outcome; rationale if Global edited.", kind: "task", actions: [{ id: "next", label: "Notify Region & Countries", to: "A14", tone: "primary" }] },
  { id: "A14", phase: "afterL3", role: "sanity", col: 12, label: "Vn+1 stored in SANITY", detail: "SANITY (storage) holds only the aligned final version along with the finalised scenarios, for leadership review. Automatic.", kind: "system", effect: "archive", actions: [{ id: "auto", label: "Archive Vn+1", to: "end" }] },
];

export const STEP_MAP: Record<string, FlowStep> = Object.fromEntries(STEPS.map((s) => [s.id, s]));

export function stepsOf(phase: PhaseId) {
  return STEPS.filter((s) => s.phase === phase);
}

export type FlowEdge = { from: string; to: string; style: "solid" | "reject" | "optional"; twoWay?: boolean };

/** Edges drawn on the swimlane: derived from step actions plus the links that are not actions. */
export function edgesOf(phase: PhaseId): FlowEdge[] {
  const edges: FlowEdge[] = [];
  for (const s of stepsOf(phase)) {
    for (const a of s.actions) {
      if (a.to === "end") continue;
      edges.push({ from: s.id, to: a.to, style: a.tone === "reject" ? "reject" : "solid" });
    }
  }
  if (phase === "initial") edges.push({ from: "I8", to: "I4", style: "optional" });
  if (phase === "beforeL3") edges.push({ from: "B4a", to: "B4", style: "optional" });
  if (phase === "afterL3") {
    edges.push({ from: "A11", to: "A12", style: "solid", twoWay: true });
    edges.push({ from: "A12", to: "A12a", style: "solid" });
  }
  return edges;
}

/** The step a case enters when a new update cycle starts. */
export const CYCLE_START: Record<"beforeL3" | "afterL3", string> = { beforeL3: "B1", afterL3: "A1" };
