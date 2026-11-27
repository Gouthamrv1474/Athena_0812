// Pure state machine for the governance flow. No React, no storage: every function takes a GovState and
// returns a new one, so it can be unit-tested, seeded by replaying actions, and persisted as JSON.

import {
  CYCLE_START,
  ROLES,
  STEP_MAP,
  rolesFor,
  type ActorId,
  type FlowStep,
  type PhaseId,
  type RoleId,
  type StepAction,
} from "./flow";
import type { PlatformId, SourceId } from "./project-profile";
import { ASSUMPTIONS, ASSUMPTION_MAP, COUNTRIES, COUNTRY_MAP, SCENARIOS, impactOf, round1, type Proposal, type Review } from "./assumptions";
import { autofill, blockers, composeRejectNote, evaluateChecks, inp } from "./step-rules";

export type GovSettings = {
  /** Q8 (still open): who may submit the Country team's assumptions to the Assumption Reviewer. */
  q8: "lead" | "any";
};

export const DEFAULT_SETTINGS: GovSettings = { q8: "lead" };

/** Default response window when Countries are notified, until the requesting Country team proposes a date (illustrative). */
export const DEFAULT_WINDOW_DAYS = 10;

export type AuditKind = "step" | "system" | "role" | "version" | "deadline" | "challenge" | "case-log" | "profile" | "scenario";

export type AuditEntry = {
  id: string;
  /** Demo day number; day 0 is DAY_ZERO below. */
  day: number;
  cycle: number;
  phase: PhaseId;
  stepId: string | null;
  actor: string;
  action: string;
  note?: string;
  kind: AuditKind;
};

export type Deadline = {
  setDay: number;
  dueDay: number;
  windowNote: string;
  /** Q1: the requester (Country team or Region) proposes the date; the Forecast Owner can modify or negotiate it. */
  requestedBy: string;
  requestedDays: number;
  agreedBy?: string;
  received: boolean;
  /** Reminder offsets (3, 2, 1 days before due) already sent. */
  remindersSent: number[];
  escalation?: { day: number; recipient: string };
};

export type Handshake = {
  global: boolean;
  region: boolean;
  notes: string[];
};

export type VersionScenario = { id: string; label: string; netSales: number };

export type VersionRecord = {
  n: number;
  day: number;
  cycle: number;
  netSales: number;
  delta: number;
  summary: string[];
  /** Q7: scenarios travel with the version (baseline, upside, downside). */
  scenarios: VersionScenario[];
  /** Q5: set when Global and Region both confirmed an aligned version. */
  aligned: boolean;
  /** Day the final version was stored in SANITY, once the push has completed. */
  archivedDay?: number;
};

/** 5.12: a what-if scenario that belongs to one user. Private until its owner submits it. It never changes the forecast. */
export type ScenarioStatus = "private" | "submitted" | "promoted" | "returned";

export type PersonalScenario = {
  id: string;
  name: string;
  /** The user it belongs to. While it is private only this user can see it. */
  owner: ActorId;
  ownerStamp: string;
  /** Demo day it was saved. */
  createdDay: number;
  /** Version of the Source of Truth it was built from. */
  basedOnVersion: number;
  /** Assumption id to what-if value. Everything not listed stays at the Source of Truth value. */
  changes: Record<string, number>;
  status: ScenarioStatus;
  submittedDay?: number;
  decidedDay?: number;
  decidedBy?: string;
  decisionNote?: string;
  /** Versions it travelled with into SANITY, once the Forecast Owner picked it at Owner review. */
  carriedIn?: number[];
};

export type GovCase = {
  forecastId: string;
  /** Q2: CCO Platform and Product Source replace the term "archetype". */
  platform: PlatformId;
  source: SourceId;
  /** Q4: for regional Generics and AI BD projects the Region owns the forecast instead of Global. */
  regionOwned?: boolean;
  /** Where the product sits on the L-3 timeline. */
  lifecycle: PhaseId;
  /** Phase of the current (or last) cycle. */
  phase: PhaseId;
  /** Current step, or null when idle between cycles. */
  stepId: string | null;
  cycle: number;
  /** Latest version pushed to SANITY (the Source of Truth); 0 = none yet. */
  version: number;
  holders: Record<RoleId, string[]>;
  handshake: Handshake;
  deadline?: Deadline;
  audit: AuditEntry[];
  /** Current (Source of Truth) value of each assumption. */
  assumptions: Record<string, number>;
  /** CoE's pending global changes for this cycle. */
  draft: Record<string, { value: number; note: string }>;
  /** Countries notified (automatically, at A4a) for this cycle. */
  countries: string[];
  /** Country submissions (the shared file) and Region's review of them. */
  proposals: Record<string, Record<string, Proposal>>;
  review: Record<string, Record<string, Review>>;
  /** Country-level values that were accepted into a pushed version. */
  overrides: Record<string, Record<string, number>>;
  /** What was entered on each step's screen, by step id. */
  inputs: Record<string, Record<string, unknown>>;
  /** 2031 net sales (USD m) of the Source of Truth version. */
  netSales: number;
  versions: VersionRecord[];
  /** 5.12: personal what-if scenarios. Kept apart from the working forecast and the Source of Truth. */
  scenarios?: PersonalScenario[];
  /** AI services status for this demo. Degraded means AI features are unavailable and a manual path is used. */
  ai?: "normal" | "degraded";
};

export type CaseLogRow = {
  id: string;
  forecastId: string;
  platform: PlatformId;
  source: SourceId;
  product: string;
  region: string;
  /** Q9: markets without a regional structure (US, Canada) deal with Global directly. */
  direct?: boolean;
  dateShared: number;
  initiatedBy: string;
  feedback: string;
  impact: string;
  status: "WIP" | "Closed";
};

export type GovState = {
  day: number;
  seq: number;
  cases: Record<string, GovCase>;
  caseLog: CaseLogRow[];
  settings: GovSettings;
};

/** Day 0 of the demo clock. */
export const DAY_ZERO = new Date("2026-11-03T00:00:00Z");

export function dayToDate(day: number) {
  return new Date(DAY_ZERO.getTime() + day * 86_400_000);
}

export function formatDay(day: number) {
  return dayToDate(day).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export const ACTOR_NAMES: Record<ActorId, string> = {
  accountable: "Nalina Sen",
  "fc-coe": "Dr. Gaurav Verma",
  region: "Marcus Lindner",
  country: "Claire Dupont",
  "country-colead": "Matteo Rossi",
  stakeholders: "Thomas Richter",
  governance: "Dr. Elena Rostova",
  audience: "Priya Nair",
};

export const ACTOR_LABELS: Record<ActorId, string> = {
  accountable: "Forecast Owner",
  "fc-coe": "CoE / Co-owners",
  region: "Assumption Reviewer (Region)",
  country: "Country Team (Editor Lead)",
  "country-colead": "Country Team (Co-lead)",
  stakeholders: "Requestor",
  governance: "Governance Board",
  audience: "Audience (read-only)",
};

/** Actors that can take part in the governance flow. The Governance Board is intentionally absent (not in the SME flow). */
export const ACTIVE_ACTORS: ActorId[] = ["accountable", "fc-coe", "region", "country", "country-colead", "stakeholders", "audience"];

function actorStamp(actor: ActorId | "system") {
  return actor === "system" ? "ATHENA (system)" : `${ACTOR_NAMES[actor]} · ${ACTOR_LABELS[actor]}`;
}

export function defaultHolders(): Record<RoleId, string[]> {
  return {
    "forecast-owner": ["Nalina Sen"],
    coe: ["Dr. Gaurav Verma (CoE)"],
    aor: ["Nalina Sen (Global holder)"],
    "region-input": ["Marcus Lindner (criteria based)"],
    "country-lead": [],
    "country-coleads": [],
    sanity: ["SANITY (system)"],
  };
}

export function newCase(forecastId: string, profile: { platform: PlatformId; source: SourceId }, netSales = 0): GovCase {
  return {
    forecastId,
    platform: profile.platform,
    source: profile.source,
    lifecycle: "initial",
    phase: "initial",
    stepId: "I1",
    cycle: 0,
    version: 0,
    holders: defaultHolders(),
    handshake: { global: false, region: false, notes: [] },
    audit: [],
    assumptions: Object.fromEntries(ASSUMPTIONS.map((a) => [a.id, a.baseline])),
    draft: {},
    countries: [],
    proposals: {},
    review: {},
    overrides: {},
    inputs: {},
    netSales,
    versions: [],
  };
}

export function initialState(): GovState {
  return { day: 0, seq: 0, cases: {}, caseLog: [], settings: { ...DEFAULT_SETTINGS } };
}

// ---------- helpers ----------

function cloneState(s: GovState): GovState {
  return structuredClone(s);
}

function log(s: GovState, c: GovCase, entry: Omit<AuditEntry, "id" | "day" | "cycle" | "phase" | "stepId"> & { day?: number; stepId?: string | null }) {
  s.seq += 1;
  c.audit.push({
    id: `${c.forecastId}-${s.seq}`,
    day: entry.day ?? s.day,
    cycle: c.cycle,
    phase: c.phase,
    stepId: entry.stepId === undefined ? c.stepId : entry.stepId,
    actor: entry.actor,
    action: entry.action,
    note: entry.note,
    kind: entry.kind,
  });
}

/** Folds the cycle's CoE changes and accepted country proposals into the baseline when a version is pushed. */
function applyPush(c: GovCase) {
  let delta = 0;
  const summary: string[] = [];
  for (const [id, d] of Object.entries(c.draft)) {
    const def = ASSUMPTION_MAP[id];
    delta += (d.value - c.assumptions[id]) * def.sensitivity;
    summary.push(`${def.label}: ${c.assumptions[id]} → ${d.value}`);
    c.assumptions[id] = d.value;
  }
  for (const country of c.countries) {
    for (const [id, p] of Object.entries(c.proposals[country] ?? {})) {
      if (c.review[country]?.[id]?.status !== "accepted" || p.value === c.assumptions[id]) continue;
      const def = ASSUMPTION_MAP[id];
      delta += (p.value - c.assumptions[id]) * def.sensitivity * (COUNTRY_MAP[country]?.weight ?? 0);
      c.overrides[country] = { ...(c.overrides[country] ?? {}), [id]: p.value };
      summary.push(`${country} ${def.label}: ${p.value}`);
    }
  }
  c.draft = {};
  c.proposals = {};
  c.review = {};
  return { delta: round1(delta), summary };
}

/** Scenarios that travel with a version into SANITY: the Owner's selection, or baseline / upside / downside. */
/** A scenario that can travel with a version: one from the catalogue, or a personal scenario the Forecast Owner promoted. */
export type ScenarioOption = { id: string; label: string; note: string; multiplier: number; personal?: boolean };
/** Promoted personal scenarios are picked with this prefix on their id. */
export const PERSONAL_PREFIX = "ps:";

/** The scenarios the Forecast Owner can pick at Owner review: the catalogue, then promoted personal scenarios. A personal scenario's multiplier is its effect on the Source of Truth. */
export function scenarioOptions(c: GovCase): ScenarioOption[] {
  const promoted = (c.scenarios ?? []).filter((x) => x.status === "promoted").map((x): ScenarioOption => {
    const { delta } = scenarioNetSales(c, x);
    return { id: PERSONAL_PREFIX + x.id, label: x.name, note: `Personal scenario by ${ACTOR_NAMES[x.owner]}, promoted`, multiplier: c.netSales > 0 ? (c.netSales + delta) / c.netSales : 1, personal: true };
  });
  return [...SCENARIOS.map((x): ScenarioOption => ({ ...x })), ...promoted];
}

export function scenarioOption(c: GovCase, id: string): ScenarioOption | undefined {
  return scenarioOptions(c).find((x) => x.id === id);
}

export function versionScenarios(c: GovCase, netSales: number): VersionScenario[] {
  const picked = (inp<string[]>(c, "B6", "scenarios", []).length ? inp<string[]>(c, "B6", "scenarios", []) : inp<string[]>(c, "I5", "scenarios", []));
  const ids = picked.length ? picked : ["base", "upside", "downside"];
  return ids.map((id) => {
    const sc = scenarioOption(c, id);
    return { id, label: sc?.label ?? id, netSales: round1(netSales * (sc?.multiplier ?? 1)) };
  });
}

/** Automatic "Notify Countries" (A4a): countries in scope are notified, the Editor Lead role and local copies are created. */
function notifyCountries(s: GovState, c: GovCase) {
  const scope = inp<string[]>(c, "I1", "scope", []);
  const inScope = COUNTRIES.filter((k) => scope.includes(k.name)).map((k) => k.code);
  c.countries = inScope.length ? inScope : ["DE", "FR", "IT"];
  const leads = c.countries.map((k) => COUNTRY_MAP[k]?.lead).filter(Boolean) as string[];
  c.holders["country-lead"] = leads;
  c.holders["country-coleads"] = [...new Set(c.countries.flatMap((k) => COUNTRY_MAP[k]?.coleads ?? []))];
  c.deadline = {
    setDay: s.day,
    dueDay: s.day + DEFAULT_WINDOW_DAYS,
    windowNote: "Default window. The requesting Country team can propose a date and the Forecast Owner can negotiate it.",
    requestedBy: "Default (system)",
    requestedDays: DEFAULT_WINDOW_DAYS,
    received: false,
    remindersSent: [],
  };
  log(s, c, { actor: actorStamp("system"), action: `A4a · Countries notified automatically: ${c.countries.join(", ")}`, note: "The Country Assumption Editor Lead role is created for each country, with a local country copy (changes auto-save until submission).", kind: "role", stepId: "A4a" });
}

/** Moves a case to a step, running automatic steps (push the final version to SANITY, store it there, notify Countries). */
function goto(s: GovState, c: GovCase, to: string) {
  if (to === "end") {
    c.stepId = null;
    if (c.phase === "initial") c.lifecycle = "beforeL3";
    return;
  }
  const step = STEP_MAP[to];
  c.stepId = to;
  if (step.kind === "system") {
    if (step.effect === "publish") {
      const aligned = c.handshake.global && c.handshake.region;
      const { delta, summary } = applyPush(c);
      c.version += 1;
      c.netSales = round1(c.netSales + delta);
      const carried = versionScenarios(c, c.netSales);
      c.versions.push({ n: c.version, day: s.day, cycle: c.cycle, netSales: c.netSales, delta, summary, scenarios: carried, aligned });
      // A promoted personal scenario that was picked travels with this version into SANITY; its owner can see that.
      carried.filter((x) => x.id.startsWith(PERSONAL_PREFIX)).forEach((x) => {
        const own = c.scenarios?.find((y) => PERSONAL_PREFIX + y.id === x.id);
        if (own) own.carriedIn = [...(own.carriedIn ?? []), c.version];
      });
      log(s, c, {
        actor: actorStamp("system"),
        action: `V${c.version} pushed to SANITY${aligned ? " (aligned by Global and Region)" : ""}: now the Source of Truth (2031 net sales $${c.netSales.toFixed(1)}M)`,
        note: summary.length ? summary.join("; ") : "Drafts and intermediate files stay in Athena.",
        kind: "version",
        stepId: step.id,
      });
    } else if (step.effect === "archive") {
      const v = c.versions[c.versions.length - 1];
      if (v) {
        v.archivedDay = s.day;
        log(s, c, {
          actor: actorStamp("system"),
          action: `V${v.n} stored in SANITY with ${v.scenarios.length} scenarios`,
          note: `${v.scenarios.map((x) => `${x.label} $${x.netSales.toFixed(1)}M`).join("; ")}${v.aligned ? ". Aligned version stored for leadership review." : ""}`,
          kind: "version",
          stepId: step.id,
        });
      }
    } else if (step.effect === "notify") {
      notifyCountries(s, c);
    }
    goto(s, c, step.actions[0].to);
  }
}

/** The Forecast Owner role: Global, except regional Generics and AI BD projects where the Region owns it (Q4). */
export function isOwner(c: GovCase, actor: ActorId) {
  return c.regionOwned ? actor === "region" : actor === "accountable";
}

/** Roles an actor holds on a specific case (the Region holds the Forecast Owner role on Region-owned projects). */
export function rolesOf(c: GovCase, actor: ActorId): RoleId[] {
  const base = rolesFor(actor, c.lifecycle);
  if (!c.regionOwned) return base;
  if (actor === "region") return [...new Set<RoleId>([...base, "forecast-owner"])];
  if (actor === "accountable") return base.filter((r) => r !== "forecast-owner");
  return base;
}

export function stepOf(c: GovCase): FlowStep | null {
  return c.stepId ? STEP_MAP[c.stepId] : null;
}

/** Whether an actor may act on the case's current step. */
export function canAct(state: GovState, c: GovCase, actor: ActorId): boolean {
  const step = stepOf(c);
  if (!step) return false;
  const roles = rolesOf(c, actor);
  if (step.id === "A11") return roles.includes("forecast-owner") || roles.includes("aor");
  if (step.also?.includes(actor)) return true;
  return roles.includes(step.role);
}

/** Roles that can act on the current step, for "waiting on ..." messaging. */
export function waitingOn(state: GovState, c: GovCase): RoleId[] {
  const step = stepOf(c);
  if (!step) return [];
  if (step.id === "A11") {
    const out: RoleId[] = [];
    if (!c.handshake.global) out.push("forecast-owner");
    if (!c.handshake.region) out.push("aor");
    return out;
  }
  const roles: RoleId[] = [step.role];
  if (step.id === "A7" || step.id === "A8") roles.push("country-lead");
  return roles;
}

export function actionsFor(c: GovCase): StepAction[] {
  return stepOf(c)?.actions ?? [];
}

// ---------- gates: why an action is not available ----------
// One place for the rules and the words. The engine uses these to refuse an action; the interface shows the same
// sentence to the user. Each reason says what is in the way and who can act, so it needs no decoding.

const REQUESTERS: ActorId[] = ["accountable", "stakeholders", "region"];

function roleList(roles: RoleId[]) {
  return roles.map((r) => ROLES[r].label).join(" and ");
}

/** Why `actor` cannot take `actionId` on the case's current step, or null when the gate is open. */
export function whyCannotAct(state: GovState, c: GovCase, actor: ActorId, actionId?: string): string | null {
  const step = stepOf(c);
  if (!step) return "There is no task in progress on this forecast.";
  if (!canAct(state, c, actor)) return `This task belongs to ${roleList(waitingOn(state, c))}. You are acting as ${ACTOR_LABELS[actor]}, so you can read it but not act on it.`;
  if (actionId && !step.actions.some((a) => a.id === actionId)) return "That action is not available at this step.";
  // Q8 (still open): by default only the Country Assumption Editor Lead submits to the Assumption Reviewer.
  if (step.id === "A8" && actionId === "next" && state.settings.q8 === "lead" && actor === "country-colead") return "Only the Country Assumption Editor Lead can submit (open query Q8).";
  return null;
}

/** Why a new update cycle (B1 or A1) cannot be started now, or null when it can. */
export function whyCannotStartCycle(c: GovCase, actor: ActorId): string | null {
  if (c.lifecycle === "initial") return "Update cycles start once V1 is published. This forecast is still being created.";
  if (c.stepId !== null) return `An update cycle is already running (step ${c.stepId}). Finish it before starting another.`;
  if (!REQUESTERS.includes(actor)) return `Only the Forecast Owner, authorised stakeholders or Region can request an update. You are acting as ${ACTOR_LABELS[actor]}.`;
  return null;
}

/** Why L-3 cannot be marked as reached now, or null when it can. */
export function whyCannotMarkL3(c: GovCase, actor: ActorId): string | null {
  if (c.lifecycle === "afterL3") return "L-3 has already been reached for this forecast. This cannot be undone.";
  if (c.lifecycle !== "beforeL3") return "L-3 can only be marked once V1 is published and the forecast is in its Before L-3 life cycle.";
  if (c.stepId !== null) return `An update cycle is running (step ${c.stepId}). Mark L-3 between cycles.`;
  if (!isOwner(c, actor)) return `Only the ${c.regionOwned ? "Region" : "Forecast Owner"} can mark L-3 as reached. You are acting as ${ACTOR_LABELS[actor]}.`;
  return null;
}

// ---------- transitions ----------

export type ActInput = { actor: ActorId; actionId: string; note?: string; days?: number; day?: number; autofill?: boolean };

export function act(state: GovState, forecastId: string, input: ActInput): GovState {
  const s = cloneState(state);
  const c = s.cases[forecastId];
  if (!c) return state;
  if (input.day !== undefined) s.day = input.day;
  const step = stepOf(c);
  if (!step || whyCannotAct(s, c, input.actor, input.actionId)) return state;
  const action = step.actions.find((a) => a.id === input.actionId)!;
  if (input.autofill) autofill(c, step.id, action.id);
  let note = input.note?.trim() || inp<string>(c, step.id, "note", "").trim() || undefined;
  if (!note && step.id === "A9" && action.id === "reject") note = composeRejectNote(c) || undefined;
  // Keep the rationale with the step's inputs so the requirement checks see it however the action was submitted.
  if (note) c.inputs[step.id] = { ...(c.inputs[step.id] ?? {}), note };
  if (action.note?.required && !note) return state;
  if (blockers(c, step.id, action.id)) return state;

  log(s, c, { actor: actorStamp(input.actor), action: `${step.id} · ${step.label} — ${action.label}`, note, kind: "step" });

  if (step.id === "I1") {
    const platform = inp<string>(c, "I1", "platform", "");
    const source = inp<string>(c, "I1", "source", "");
    if (platform) c.platform = platform as PlatformId;
    if (source) c.source = source as SourceId;
    // Q4: regional Generics and AI BD projects are owned by the Region, not by Global.
    if (inp<boolean>(c, "I1", "regional", false) && c.platform === "generics-ai" && c.source === "bd") {
      c.regionOwned = true;
      c.holders["forecast-owner"] = [`${ACTOR_NAMES.region} (Region)`];
      log(s, c, { actor: actorStamp("system"), action: "Region is the Forecast Owner for this regional Generics and AI BD project", kind: "role" });
    }
  }
  if (step.id === "I2") {
    const owner = inp<string>(c, "I2", "owner", "");
    const co = inp<string>(c, "I2", "coowner", "");
    const backup = inp<string>(c, "I2", "backup", "");
    if (owner && !c.regionOwned) c.holders["forecast-owner"] = [owner];
    if (co) c.holders.coe = [co, ...(backup ? [backup] : [])];
  }
  if (step.id === "A7" && c.deadline) {
    // Q1: the requester (the Country team) proposes the due date.
    const days = Math.max(1, Math.round(input.days ?? inp<number>(c, "A7", "days", c.deadline.requestedDays)));
    if (days !== c.deadline.requestedDays || c.deadline.requestedBy.startsWith("Default")) {
      c.deadline.requestedBy = actorStamp(input.actor);
      c.deadline.requestedDays = days;
      c.deadline.dueDay = c.deadline.setDay + days;
      c.deadline.windowNote = `Proposed by the Country team: ${days} days. The Forecast Owner can modify or negotiate.`;
      log(s, c, { actor: actorStamp(input.actor), action: `Country team proposes a response date: ${formatDay(c.deadline.dueDay)} (${days} days)`, kind: "deadline" });
    }
  }
  if (step.id === "A8" && c.deadline) {
    c.deadline.received = true;
    log(s, c, { actor: actorStamp("system"), action: "Input received — deadline met", kind: "deadline" });
  }

  goto(s, c, action.to);
  return s;
}

/** A11 / A12: the Global ⇄ Region handshake. Both confirmations plus a rationale are recorded. */
export function confirmHandshake(state: GovState, forecastId: string, input: { actor: ActorId; side: "global" | "region"; note: string; day?: number; ack?: boolean }): GovState {
  const s = cloneState(state);
  const c = s.cases[forecastId];
  if (!c || c.stepId !== "A11") return state;
  if (input.day !== undefined) s.day = input.day;
  const roles = rolesOf(c, input.actor);
  const role: RoleId = input.side === "global" ? "forecast-owner" : "aor";
  if (!roles.includes(role) || !input.note.trim() || c.handshake[input.side]) return state;
  // A version prepared while AI services were degraded needs Global to acknowledge it.
  if (c.ai === "degraded" && input.side === "global" && !input.ack && !inp<boolean>(c, "A11", "ackDegraded", false)) return state;
  c.handshake[input.side] = true;
  c.handshake.notes.push(`${input.side === "global" ? "Global" : "Region"}: ${input.note.trim()}`);
  log(s, c, {
    actor: actorStamp(input.actor),
    action: input.side === "global" ? "A11 · Global confirms" : "A12 · Region confirms (Assumption Reviewer)",
    note: input.note.trim(),
    kind: "step",
  });
  if (c.handshake.global && c.handshake.region) {
    log(s, c, { actor: actorStamp("system"), action: "Handshake complete — aligned: both confirmations and rationale recorded", note: "A common baseline is maintained from both the Global and Regional perspectives. Alignment itself happens offline for now.", kind: "system" });
    goto(s, c, "A12a");
  }
  return s;
}

/** Q5: alignment is required. If Global and Region have not aligned, that is recorded and the handshake stays open. */
export function recordNotAligned(state: GovState, forecastId: string, input: { actor: ActorId; note: string; day?: number }): GovState {
  const s = cloneState(state);
  const c = s.cases[forecastId];
  if (!c || c.stepId !== "A11" || !input.note.trim()) return state;
  const roles = rolesOf(c, input.actor);
  if (!roles.includes("forecast-owner") && !roles.includes("aor")) return state;
  if (input.day !== undefined) s.day = input.day;
  log(s, c, { actor: actorStamp(input.actor), action: "A11 · Alignment not yet reached: continue offline", note: `${input.note.trim()} (Alignment is required before the version is published.)`, kind: "challenge" });
  return s;
}

/** Decision 2: Global can challenge assumptions at any stage. Logged without moving the case. */
export function challenge(state: GovState, forecastId: string, input: { actor: ActorId; note: string; day?: number }): GovState {
  const s = cloneState(state);
  const c = s.cases[forecastId];
  if (!c || !input.note.trim() || input.actor !== "accountable") return state;
  if (input.day !== undefined) s.day = input.day;
  log(s, c, { actor: actorStamp(input.actor), action: "Global challenge raised", note: input.note.trim(), kind: "challenge" });
  return s;
}

/** Starts the next update cycle (B1 / A1) from idle. The Owner, or an authorised stakeholder / Region. */
export function startCycle(state: GovState, forecastId: string, input: { actor: ActorId; day?: number }): GovState {
  const s = cloneState(state);
  const c = s.cases[forecastId];
  if (!c || whyCannotStartCycle(c, input.actor)) return state;
  if (input.day !== undefined) s.day = input.day;
  const phase = c.lifecycle as "beforeL3" | "afterL3";
  c.cycle += 1;
  c.phase = phase;
  c.stepId = CYCLE_START[phase];
  c.handshake = { global: false, region: false, notes: [] };
  c.deadline = undefined;
  c.inputs = {};
  c.draft = {};
  c.countries = [];
  c.proposals = {};
  c.review = {};
  log(s, c, { actor: actorStamp(input.actor), action: `Update cycle ${c.cycle} started`, note: `Entered at ${c.stepId}`, kind: "system" });
  return s;
}

/** A0: L-3 reached; the Assumption Reviewer role passes from Global holders to someone from Region. */
export function markL3(state: GovState, forecastId: string, input: { actor: ActorId; day?: number }): GovState {
  const s = cloneState(state);
  const c = s.cases[forecastId];
  if (!c || whyCannotMarkL3(c, input.actor)) return state;
  if (input.day !== undefined) s.day = input.day;
  c.lifecycle = "afterL3";
  c.holders.aor = [`${ACTOR_NAMES.region} (Region)`];
  c.holders["region-input"] = [];
  log(s, c, {
    actor: actorStamp(input.actor),
    action: "A0 · L-3 reached — Assumption Reviewer passes from Global to Region",
    note: "Global keeps the right to challenge and edit.",
    kind: "role",
    stepId: "A0",
  });
  return s;
}

export function setProfile(state: GovState, forecastId: string, profile: { platform?: PlatformId; source?: SourceId }): GovState {
  const s = cloneState(state);
  const c = s.cases[forecastId];
  if (!c) return state;
  const platform = profile.platform ?? c.platform;
  const source = profile.source ?? c.source;
  if (platform === c.platform && source === c.source) return state;
  log(s, c, { actor: "Demo control", action: `Project profile changed to ${platform} · ${source}`, kind: "profile" });
  c.platform = platform;
  c.source = source;
  return s;
}

/** Q1: the Forecast Owner can modify or negotiate the due date the Country team proposed. */
export function overrideDeadline(state: GovState, forecastId: string, input: { actor: ActorId; days: number; note?: string; day?: number }): GovState {
  const s = cloneState(state);
  const c = s.cases[forecastId];
  if (!c || !c.deadline || c.deadline.received || !isOwner(c, input.actor)) return state;
  if (!(input.days >= 1)) return state;
  if (input.day !== undefined) s.day = input.day;
  const d = c.deadline;
  d.dueDay = d.setDay + Math.round(input.days);
  d.agreedBy = actorStamp(input.actor);
  d.windowNote = input.note?.trim() || `Agreed with the Forecast Owner: ${Math.round(input.days)} days.`;
  d.remindersSent = d.remindersSent.filter((off) => s.day >= d.dueDay - off);
  if (d.escalation && s.day <= d.dueDay) d.escalation = undefined;
  log(s, c, { actor: actorStamp(input.actor), action: `Forecast Owner agrees the response date: ${formatDay(d.dueDay)} (${Math.round(input.days)} days)`, note: input.note?.trim() || undefined, kind: "deadline" });
  return s;
}

export function setSetting<K extends keyof GovSettings>(state: GovState, key: K, value: GovSettings[K]): GovState {
  return { ...state, settings: { ...state.settings, [key]: value } };
}

// ---------- Screen data: inputs, shared file, review, QA ----------

function mutable(state: GovState, forecastId: string, actor: ActorId, step: string) {
  const c = state.cases[forecastId];
  if (!c || c.stepId !== step || !canAct(state, c, actor)) return null;
  return c;
}

/** Saves one field of the current step's screen. */
export function setInput(state: GovState, forecastId: string, input: { actor: ActorId; step: string; key: string; value: unknown }): GovState {
  const s = cloneState(state);
  const c = s.cases[forecastId];
  const onStep = c && (c.stepId === input.step || (input.step === "A12" && c.stepId === "A11"));
  if (!c || !onStep || !canAct(s, c, input.actor)) return state;
  c.inputs[input.step] = { ...(c.inputs[input.step] ?? {}), [input.key]: input.value };
  return s;
}

/** CoE's global change for this cycle (Update FC). Setting a value equal to the baseline clears the change. */
export function setDraft(state: GovState, forecastId: string, input: { actor: ActorId; assumptionId: string; value: number; note?: string }): GovState {
  const s = cloneState(state);
  const c = mutable(s, forecastId, input.actor, "B4") ?? mutable(s, forecastId, input.actor, "I4");
  if (!c) return state;
  if (input.value === c.assumptions[input.assumptionId]) delete c.draft[input.assumptionId];
  else c.draft[input.assumptionId] = { value: input.value, note: input.note ?? c.draft[input.assumptionId]?.note ?? "" };
  return s;
}

/** A Co-lead edits the shared file for their country. Editing a row clears any earlier review of it. */
export function setProposal(state: GovState, forecastId: string, input: { actor: ActorId; country: string; assumptionId: string; value: number | null; evidence?: string }): GovState {
  const s = cloneState(state);
  const c = mutable(s, forecastId, input.actor, "A8");
  if (!c || !c.countries.includes(input.country)) return state;
  const map = (c.proposals[input.country] = { ...(c.proposals[input.country] ?? {}) });
  if (input.value === null) delete map[input.assumptionId];
  else map[input.assumptionId] = { value: input.value, evidence: input.evidence ?? map[input.assumptionId]?.evidence ?? "", by: ACTOR_NAMES[input.actor] };
  if (c.review[input.country]) delete c.review[input.country][input.assumptionId];
  return s;
}

/** Region's per-assumption review (A9). The overall decision is still accept / reject. */
export function setReview(state: GovState, forecastId: string, input: { actor: ActorId; country: string; assumptionId: string; status: "accepted" | "rejected" | null; comment?: string }): GovState {
  const s = cloneState(state);
  const c = mutable(s, forecastId, input.actor, "A9");
  if (!c) return state;
  c.review[input.country] = { ...(c.review[input.country] ?? {}) };
  if (input.status === null) delete c.review[input.country][input.assumptionId];
  else c.review[input.country][input.assumptionId] = { status: input.status, comment: input.comment ?? c.review[input.country][input.assumptionId]?.comment ?? "" };
  return s;
}

/** Runs the technical QA checks for B5 (model) or A10 (consolidation) and stores the results. */
export function runChecks(state: GovState, forecastId: string, input: { actor: ActorId; step: "B5" | "A10" }): GovState {
  const s = cloneState(state);
  const c = mutable(s, forecastId, input.actor, input.step);
  if (!c) return state;
  c.inputs[input.step] = { ...(c.inputs[input.step] ?? {}), results: evaluateChecks(c, input.step === "B5" ? "model" : "consolidation") };
  log(s, c, { actor: actorStamp(input.actor), action: `${input.step} · Technical QA checks run`, kind: "system", stepId: input.step });
  return s;
}

/** "Fill with demo data" for the current step. */
export function fillStep(state: GovState, forecastId: string, input: { actor: ActorId; actionId?: string }): GovState {
  const s = cloneState(state);
  const c = s.cases[forecastId];
  if (!c || !c.stepId || !canAct(s, c, input.actor)) return state;
  autofill(c, c.stepId, input.actionId);
  return s;
}

/** WS5 demo: AI services become unavailable (or recover). Logged on every case in progress. */
export function setAiMode(state: GovState, mode: "normal" | "degraded"): GovState {
  const s = cloneState(state);
  for (const c of Object.values(s.cases)) {
    c.ai = mode;
    if (c.stepId) {
      log(s, c, {
        actor: actorStamp("system"),
        action: mode === "degraded" ? "AI services degraded: AI suggestions and generated summaries unavailable" : "AI services restored",
        note: mode === "degraded" ? "Manual steps continue. Versions prepared in this mode need Forecast Owner acknowledgement before they are pushed." : undefined,
        kind: "system",
      });
    }
  }
  return s;
}

// ---------- Case log (Before L-3 region input requests) ----------

/** Markets with no regional structure deal with Global directly (query Q9). */
export const DIRECT_MARKETS = ["United States", "Canada"];

export function requestRegionInput(state: GovState, forecastId: string, input: { actor: ActorId; product: string; region: string; feedbackRequest: string; day?: number }): GovState {
  const s = cloneState(state);
  const c = s.cases[forecastId];
  if (!c || c.lifecycle === "afterL3" || !isOwner(c, input.actor)) return state;
  if (input.day !== undefined) s.day = input.day;
  s.seq += 1;
  const direct = DIRECT_MARKETS.some((m) => input.region.startsWith(m));
  s.caseLog.push({
    id: `CL-${String(s.caseLog.length + 1).padStart(3, "0")}`,
    forecastId,
    platform: c.platform,
    source: c.source,
    product: input.product,
    region: input.region,
    direct,
    dateShared: s.day,
    initiatedBy: ACTOR_NAMES[input.actor],
    feedback: "",
    impact: "",
    status: "WIP",
  });
  const step = c.lifecycle === "initial" ? "I8" : "B4a";
  log(s, c, { actor: actorStamp(input.actor), action: `${step} · ${direct ? "Country" : "Region"} input requested (criteria based)`, note: input.feedbackRequest.trim() || undefined, kind: "case-log", stepId: step });
  return s;
}

// ---------- Personal scenarios (5.12) ----------
// A personal scenario is a what-if that belongs to one user. It is saved under that user's name with a date and the version
// it was built from, stays private until the owner submits it, and is promoted or returned by the Forecast Owner.
// None of these functions touch the assumptions, the draft, the proposals or the versions: the working forecast and the
// Source of Truth are exactly as they were. Only a final version pushed to SANITY changes the Source of Truth.

/** Everyone who works on a forecast can try a what-if. The Audience reads only, and the Governance Board is not in the flow. */
export const SCENARIO_BUILDERS: ActorId[] = ["accountable", "fc-coe", "region", "country", "country-colead", "stakeholders"];
export const canBuildScenarios = (actor: ActorId) => SCENARIO_BUILDERS.includes(actor);

/** What the viewer may see: their own scenarios in every status, promoted ones (they are governed), and, for the Forecast Owner, everything that has been submitted. Another user's private scenario is never visible. */
export function scenariosVisibleTo(c: GovCase, actor: ActorId): PersonalScenario[] {
  if (!canBuildScenarios(actor)) return [];
  return (c.scenarios ?? []).filter((x) => x.owner === actor || x.status === "promoted" || (isOwner(c, actor) && x.status !== "private"));
}

/** 2031 net sales (USD m) of a scenario against the Source of Truth it was built from. */
export function scenarioNetSales(c: GovCase, sc: Pick<PersonalScenario, "changes">) {
  const delta = round1(Object.entries(sc.changes).reduce((sum, [id, v]) => {
    const def = ASSUMPTION_MAP[id];
    return def ? sum + impactOf(def, c.assumptions[id] ?? def.baseline, v) : sum;
  }, 0));
  return { netSales: round1(c.netSales + delta), delta };
}

/** Only values that differ from the Source of Truth count as changes. */
export function cleanScenarioChanges(c: GovCase, changes: Record<string, number>): Record<string, number> {
  return Object.fromEntries(Object.entries(changes).filter(([id, v]) => ASSUMPTION_MAP[id] && Number.isFinite(v) && v !== (c.assumptions[id] ?? ASSUMPTION_MAP[id].baseline)));
}

export function whyCannotSaveScenario(c: GovCase, actor: ActorId, name: string, changes: Record<string, number>): string | null {
  if (!canBuildScenarios(actor)) return `${ACTOR_LABELS[actor]} can view forecasts but not build scenarios.`;
  if (!name.trim()) return "Give the scenario a name.";
  if (Object.keys(cleanScenarioChanges(c, changes)).length === 0) return "Change at least one assumption from its Source of Truth value.";
  return null;
}

/** Saves a private scenario under the actor's name. Not logged in the shared audit trail: it is not governed until submitted. */
export function saveScenario(state: GovState, forecastId: string, input: { actor: ActorId; name: string; changes: Record<string, number>; day?: number }): GovState {
  const s = cloneState(state);
  const c = s.cases[forecastId];
  if (!c || whyCannotSaveScenario(c, input.actor, input.name, input.changes)) return state;
  if (input.day !== undefined) s.day = input.day;
  s.seq += 1;
  c.scenarios = [...(c.scenarios ?? []), {
    id: `${forecastId}-SC${s.seq}`,
    name: input.name.trim().slice(0, 60),
    owner: input.actor,
    ownerStamp: actorStamp(input.actor),
    createdDay: s.day,
    basedOnVersion: c.version,
    changes: cleanScenarioChanges(c, input.changes),
    status: "private",
  }];
  return s;
}

/** The owner offers a private (or returned) scenario for review. From here it is visible to the Forecast Owner and logged. */
export function submitScenario(state: GovState, forecastId: string, input: { actor: ActorId; scenarioId: string; day?: number }): GovState {
  const s = cloneState(state);
  const c = s.cases[forecastId];
  const sc = c?.scenarios?.find((x) => x.id === input.scenarioId);
  if (!c || !sc || sc.owner !== input.actor || (sc.status !== "private" && sc.status !== "returned")) return state;
  if (input.day !== undefined) s.day = input.day;
  sc.status = "submitted";
  sc.submittedDay = s.day;
  sc.decidedDay = undefined;
  sc.decidedBy = undefined;
  sc.decisionNote = undefined;
  log(s, c, { actor: actorStamp(input.actor), action: `Scenario submitted for review: ${sc.name}`, note: "Submitted by its owner. The working forecast and the Source of Truth are unchanged.", kind: "scenario" });
  return s;
}

/** The Forecast Owner promotes a submitted scenario to a governed candidate, or returns it with a reason. A rationale is required either way. */
export function decideScenario(state: GovState, forecastId: string, input: { actor: ActorId; scenarioId: string; decision: "promote" | "return"; note: string; day?: number }): GovState {
  const s = cloneState(state);
  const c = s.cases[forecastId];
  const sc = c?.scenarios?.find((x) => x.id === input.scenarioId);
  if (!c || !sc || sc.status !== "submitted" || !isOwner(c, input.actor) || !input.note.trim()) return state;
  if (input.day !== undefined) s.day = input.day;
  sc.status = input.decision === "promote" ? "promoted" : "returned";
  sc.decidedDay = s.day;
  sc.decidedBy = actorStamp(input.actor);
  sc.decisionNote = input.note.trim();
  log(s, c, {
    actor: actorStamp(input.actor),
    action: input.decision === "promote" ? `Scenario promoted: ${sc.name}` : `Scenario returned: ${sc.name}`,
    note: `${input.note.trim()} (${input.decision === "promote" ? "A candidate for the next version's scenarios. " : ""}The Source of Truth changes only when a final version is pushed to SANITY.)`,
    kind: "scenario",
  });
  return s;
}

/** The owner removes a scenario that is still private or was returned. */
export function deleteScenario(state: GovState, forecastId: string, input: { actor: ActorId; scenarioId: string }): GovState {
  const s = cloneState(state);
  const c = s.cases[forecastId];
  const sc = c?.scenarios?.find((x) => x.id === input.scenarioId);
  if (!c || !sc || sc.owner !== input.actor || (sc.status !== "private" && sc.status !== "returned")) return state;
  c.scenarios = (c.scenarios ?? []).filter((x) => x.id !== input.scenarioId);
  return s;
}

/** Region responds, or the Country directly for markets without a regional structure (query Q9). */
export function closeCaseLog(state: GovState, caseId: string, input: { actor: ActorId; feedback: string; impact: string; day?: number }): GovState {
  const s = cloneState(state);
  const row = s.caseLog.find((r) => r.id === caseId);
  if (!row || row.status === "Closed" || !input.feedback.trim()) return state;
  const allowed: ActorId[] = row.direct ? ["country", "country-colead"] : ["region"];
  if (!allowed.includes(input.actor)) return state;
  if (input.day !== undefined) s.day = input.day;
  row.feedback = input.feedback.trim();
  row.impact = input.impact.trim() || "None";
  row.status = "Closed";
  const c = s.cases[row.forecastId];
  if (c) log(s, c, { actor: actorStamp(input.actor), action: `${row.direct ? "Country" : "Region"} input provided (${row.id})`, note: row.feedback, kind: "case-log", stepId: c.lifecycle === "initial" ? "I8" : "B4a" });
  return s;
}

// ---------- Clock: reminders and escalation (Global-Country interaction) ----------

export const REMINDER_OFFSETS = [3, 2, 1] as const;

export function advanceClock(state: GovState, days: number): GovState {
  const s = cloneState(state);
  s.day += days;
  for (const c of Object.values(s.cases)) {
    const d = c.deadline;
    if (!d || d.received) continue;
    for (const off of REMINDER_OFFSETS) {
      if (!d.remindersSent.includes(off) && s.day >= d.dueDay - off) {
        d.remindersSent.push(off);
        log(s, c, { day: d.dueDay - off, actor: actorStamp("system"), action: `Automated reminder D-${off} sent to Country Editor Lead and Co-leads`, kind: "deadline", stepId: c.stepId });
      }
    }
    if (!d.escalation && s.day > d.dueDay) {
      d.escalation = { day: d.dueDay + 1, recipient: `${ACTOR_NAMES.accountable} (Forecast Owner — designated stakeholder)` };
      log(s, c, {
        day: d.dueDay + 1,
        actor: actorStamp("system"),
        action: "D+1 escalation notification sent to designated stakeholder",
        note: `Missed deadline recorded for audit trail: committed ${formatDay(d.dueDay)}, escalated ${formatDay(d.dueDay + 1)}.`,
        kind: "deadline",
        stepId: c.stepId,
      });
    }
  }
  return s;
}

export function deadlineDelayDays(d: Deadline, today: number) {
  return d.received ? 0 : Math.max(0, today - d.dueDay);
}

// ---------- Task queues ----------

export type GovTask = {
  forecastId: string;
  stepId: string | null;
  phase: PhaseId;
  title: string;
  hint: string;
  tone: "action" | "start";
};

export function tasksFor(state: GovState, actor: ActorId): GovTask[] {
  const tasks: GovTask[] = [];
  for (const c of Object.values(state.cases)) {
    const step = stepOf(c);
    if (step) {
      if (step.id === "A11") {
        const roles = rolesOf(c, actor);
        if (roles.includes("forecast-owner") && !c.handshake.global) tasks.push({ forecastId: c.forecastId, stepId: "A11", phase: c.phase, title: "A11 · Global confirms", hint: "Handshake: record Global's confirmation and rationale", tone: "action" });
        if (roles.includes("aor") && !c.handshake.region) tasks.push({ forecastId: c.forecastId, stepId: "A12", phase: c.phase, title: "A12 · Region confirms", hint: "Handshake: record Region's confirmation and rationale", tone: "action" });
      } else if (canAct(state, c, actor)) {
        tasks.push({ forecastId: c.forecastId, stepId: step.id, phase: c.phase, title: `${step.id} · ${step.label}`, hint: step.detail, tone: "action" });
      }
    } else if (c.lifecycle !== "initial") {
      if (isOwner(c, actor) && c.lifecycle === "beforeL3") tasks.push({ forecastId: c.forecastId, stepId: null, phase: c.lifecycle, title: "Mark L-3 reached or start an update cycle", hint: "No cycle in progress", tone: "start" });
      else if (["accountable", "stakeholders", "region"].includes(actor)) tasks.push({ forecastId: c.forecastId, stepId: null, phase: c.lifecycle, title: "Request a forecast update", hint: "No cycle in progress (authorised request)", tone: "start" });
    }
  }
  return tasks;
}

export function roleHolderSummary(c: GovCase, role: RoleId) {
  const h = c.holders[role];
  return h.length ? h.join(", ") : "Not yet assigned";
}

export { ROLES };
