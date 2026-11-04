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
import type { ArchetypeId } from "./archetypes";
import { ASSUMPTIONS, ASSUMPTION_MAP, COUNTRY_MAP, round1, type Proposal, type Review } from "./assumptions";
import { autofill, blockers, composeRejectNote, evaluateChecks, inp } from "./step-rules";

export type GovSettings = {
  /** Q1: who sets the time window for Countries. */
  q1: "owner" | "fixed";
  /** Q8: who can push assumptions to the Assumption Owner & Reviewer. */
  q8: "lead" | "any";
  /** Q5: what happens when Global and Region cannot align in the handshake. */
  q5: "global" | "escalate";
};

export const DEFAULT_SETTINGS: GovSettings = { q1: "owner", q8: "lead", q5: "global" };

/** Window used when Q1 is set to "fixed per archetype" (illustrative, not an SME number). */
export const FIXED_WINDOW_DAYS = 10;

export type AuditKind = "step" | "system" | "role" | "version" | "deadline" | "challenge" | "case-log" | "archetype";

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
  received: boolean;
  /** Reminder offsets (3, 2, 1 days before due) already sent. */
  remindersSent: number[];
  escalation?: { day: number; recipient: string };
};

export type Handshake = {
  global: boolean;
  region: boolean;
  notes: string[];
  escalated?: boolean;
};

export type VersionRecord = { n: number; day: number; cycle: number; netSales: number; delta: number; summary: string[] };

export type GovCase = {
  forecastId: string;
  archetype: ArchetypeId;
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
  /** Countries notified at A4 for this cycle. */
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
  /** AI services status for this demo. Degraded means AI features are unavailable and a manual path is used. */
  ai?: "normal" | "degraded";
};

export type CaseLogRow = {
  id: string;
  forecastId: string;
  archetype: ArchetypeId;
  product: string;
  region: string;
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
  "fc-coe": "Forecasting CoE",
  region: "Regional Lead",
  country: "Country Lead (Editor Lead)",
  "country-colead": "Country Co-lead",
  stakeholders: "Cross-Functional Stakeholder",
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
    "region-input": ["Marcus Lindner (case by case)"],
    "country-lead": [],
    "country-coleads": [],
    sanity: ["SANITY (system)"],
  };
}

export function newCase(forecastId: string, archetype: ArchetypeId, netSales = 0): GovCase {
  return {
    forecastId,
    archetype,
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

/** Moves a case to a step, running system steps (push to SANITY) automatically. */
function goto(s: GovState, c: GovCase, to: string) {
  if (to === "end") {
    c.stepId = null;
    if (c.phase === "initial") c.lifecycle = "beforeL3";
    return;
  }
  const step = STEP_MAP[to];
  c.stepId = to;
  if (step.kind === "system") {
    const { delta, summary } = applyPush(c);
    c.version += 1;
    c.netSales = round1(c.netSales + delta);
    c.versions.push({ n: c.version, day: s.day, cycle: c.cycle, netSales: c.netSales, delta, summary });
    log(s, c, {
      actor: actorStamp("system"),
      action: `V${c.version} pushed to SANITY — now the Source of Truth (2031 net sales $${c.netSales.toFixed(1)}M)`,
      note: summary.length ? summary.join("; ") : "Only the final version is pushed; drafts and intermediate files stay in Athena.",
      kind: "version",
      stepId: step.id,
    });
    goto(s, c, step.actions[0].to);
  }
}

export function stepOf(c: GovCase): FlowStep | null {
  return c.stepId ? STEP_MAP[c.stepId] : null;
}

/** Whether an actor may act on the case's current step. */
export function canAct(state: GovState, c: GovCase, actor: ActorId): boolean {
  const step = stepOf(c);
  if (!step) return false;
  if (step.id === "A10") return rolesFor(actor, c.lifecycle).includes("forecast-owner") || rolesFor(actor, c.lifecycle).includes("aor");
  if (step.also?.includes(actor)) return true;
  if (step.id === "A7" && state.settings.q8 === "any" && actor === "country-colead") return true;
  return rolesFor(actor, c.lifecycle).includes(step.role);
}

/** Roles that can act on the current step, for "waiting on ..." messaging. */
export function waitingOn(state: GovState, c: GovCase): RoleId[] {
  const step = stepOf(c);
  if (!step) return [];
  if (step.id === "A10") {
    const out: RoleId[] = [];
    if (!c.handshake.global) out.push("forecast-owner");
    if (!c.handshake.region) out.push("aor");
    return out;
  }
  const roles: RoleId[] = [step.role];
  if (step.id === "A7" && state.settings.q8 === "any") roles.push("country-coleads");
  return roles;
}

export function actionsFor(c: GovCase): StepAction[] {
  return stepOf(c)?.actions ?? [];
}

// ---------- transitions ----------

export type ActInput = { actor: ActorId; actionId: string; note?: string; days?: number; day?: number; autofill?: boolean };

export function act(state: GovState, forecastId: string, input: ActInput): GovState {
  const s = cloneState(state);
  const c = s.cases[forecastId];
  if (!c) return state;
  if (input.day !== undefined) s.day = input.day;
  const step = stepOf(c);
  if (!step || !canAct(s, c, input.actor)) return state;
  const action = step.actions.find((a) => a.id === input.actionId);
  if (!action) return state;
  if (input.autofill) autofill(c, step.id, action.id);
  let note = input.note?.trim() || inp<string>(c, step.id, "note", "").trim() || undefined;
  if (!note && step.id === "A8" && action.id === "reject") note = composeRejectNote(c) || undefined;
  // Keep the rationale with the step's inputs so the requirement checks see it however the action was submitted.
  if (note) c.inputs[step.id] = { ...(c.inputs[step.id] ?? {}), note };
  if (action.note?.required && !note) return state;
  if (blockers(c, step.id, action.id)) return state;

  log(s, c, { actor: actorStamp(input.actor), action: `${step.id} · ${step.label} — ${action.label}`, note, kind: "step" });

  if (step.id === "I2") {
    const owner = inp<string>(c, "I2", "owner", "");
    const co = inp<string>(c, "I2", "coowner", "");
    const backup = inp<string>(c, "I2", "backup", "");
    if (owner) c.holders["forecast-owner"] = [owner];
    if (co) c.holders.coe = [co, ...(backup ? [backup] : [])];
  }
  if (step.id === "A4") {
    const days = s.settings.q1 === "fixed" ? FIXED_WINDOW_DAYS : Math.max(1, Math.round(input.days ?? inp<number>(c, "A4", "days", FIXED_WINDOW_DAYS)));
    c.countries = inp<string[]>(c, "A4", "countries", []);
    const leads = c.countries.map((k) => COUNTRY_MAP[k]?.lead).filter(Boolean) as string[];
    c.holders["country-lead"] = leads.length ? leads : [ACTOR_NAMES.country];
    c.holders["country-coleads"] = [...new Set(c.countries.flatMap((k) => COUNTRY_MAP[k]?.coleads ?? []))];
    c.deadline = { setDay: s.day, dueDay: s.day + days, windowNote: note ?? "", received: false, remindersSent: [] };
    log(s, c, { actor: actorStamp("system"), action: "Country Assumption Editor Lead role created by the Forecast Owner", note: `Response due ${formatDay(c.deadline.dueDay)} (${days} days). Reminders at D-3, D-2, D-1.`, kind: "role" });
  }
  if (step.id === "A5") {
    const assign = inp<Record<string, string[]>>(c, "A5", "assign", {});
    const names = [...new Set(Object.values(assign).flat())];
    if (names.length) c.holders["country-coleads"] = names;
  }
  if (step.id === "A7" && c.deadline) {
    c.deadline.received = true;
    log(s, c, { actor: actorStamp("system"), action: "Input received — deadline met", kind: "deadline" });
  }

  goto(s, c, action.to);
  return s;
}

/** A10 / A11: the Global ⇄ Region handshake. Both confirmations plus a rationale are recorded. */
export function confirmHandshake(state: GovState, forecastId: string, input: { actor: ActorId; side: "global" | "region"; note: string; day?: number; ack?: boolean }): GovState {
  const s = cloneState(state);
  const c = s.cases[forecastId];
  if (!c || c.stepId !== "A10") return state;
  if (input.day !== undefined) s.day = input.day;
  const roles = rolesFor(input.actor, c.lifecycle);
  const role: RoleId = input.side === "global" ? "forecast-owner" : "aor";
  if (!roles.includes(role) || !input.note.trim() || c.handshake[input.side]) return state;
  // A version prepared while AI services were degraded needs Global to acknowledge it.
  if (c.ai === "degraded" && input.side === "global" && !input.ack && !inp<boolean>(c, "A10", "ackDegraded", false)) return state;
  c.handshake[input.side] = true;
  c.handshake.notes.push(`${input.side === "global" ? "Global" : "Region"}: ${input.note.trim()}`);
  log(s, c, {
    actor: actorStamp(input.actor),
    action: input.side === "global" ? "A10 · Global confirms" : "A11 · Region confirms (Assumption Owner & Reviewer)",
    note: input.note.trim(),
    kind: "step",
  });
  if (c.handshake.global && c.handshake.region) {
    log(s, c, { actor: actorStamp("system"), action: "Handshake complete — both confirmations and rationale recorded", note: "Alignment itself happens offline for now.", kind: "system" });
    goto(s, c, "A12");
  }
  return s;
}

/** Q5: Global exercises the last say (demo default) or escalates the deadlocked handshake. */
export function resolveDeadlock(state: GovState, forecastId: string, input: { actor: ActorId; note: string; day?: number }): GovState {
  const s = cloneState(state);
  const c = s.cases[forecastId];
  if (!c || c.stepId !== "A10" || input.actor !== "accountable" || !input.note.trim()) return state;
  if (input.day !== undefined) s.day = input.day;
  if (s.settings.q5 === "escalate") {
    c.handshake.escalated = true;
    log(s, c, { actor: actorStamp(input.actor), action: "A10 · Handshake not aligned — escalated", note: `${input.note.trim()} (Q5 assumption: escalate. The Governance Board persona is disabled, so this is recorded only.)`, kind: "challenge" });
    return s;
  }
  c.handshake.global = true;
  c.handshake.region = true;
  c.handshake.notes.push(`Global (last say): ${input.note.trim()}`);
  log(s, c, { actor: actorStamp(input.actor), action: "A10 · Global decides — last say (Q5 assumption)", note: input.note.trim(), kind: "challenge" });
  goto(s, c, "A12");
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
  if (!c || c.stepId !== null || c.lifecycle === "initial") return state;
  if (!(["accountable", "stakeholders", "region"] as ActorId[]).includes(input.actor)) return state;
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

/** A0: L-3 reached; the Assumption Owner & Reviewer role passes from Global holders to someone from Region. */
export function markL3(state: GovState, forecastId: string, input: { actor: ActorId; day?: number }): GovState {
  const s = cloneState(state);
  const c = s.cases[forecastId];
  if (!c || c.stepId !== null || c.lifecycle !== "beforeL3" || input.actor !== "accountable") return state;
  if (input.day !== undefined) s.day = input.day;
  c.lifecycle = "afterL3";
  c.holders.aor = [`${ACTOR_NAMES.region} (Region)`];
  c.holders["region-input"] = [];
  log(s, c, {
    actor: actorStamp(input.actor),
    action: "A0 · L-3 reached — Assumption Owner & Reviewer passes from Global to Region",
    note: "Global keeps the right to challenge and edit.",
    kind: "role",
    stepId: "A0",
  });
  return s;
}

export function setArchetype(state: GovState, forecastId: string, archetype: ArchetypeId): GovState {
  const s = cloneState(state);
  const c = s.cases[forecastId];
  if (!c || c.archetype === archetype) return state;
  const from = c.archetype;
  c.archetype = archetype;
  log(s, c, { actor: "Demo control", action: `Archetype changed ${from} → ${archetype}`, kind: "archetype" });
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
  const onStep = c && (c.stepId === input.step || (input.step === "A11" && c.stepId === "A10"));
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
  const c = mutable(s, forecastId, input.actor, "A6");
  if (!c || !c.countries.includes(input.country)) return state;
  const map = (c.proposals[input.country] = { ...(c.proposals[input.country] ?? {}) });
  if (input.value === null) delete map[input.assumptionId];
  else map[input.assumptionId] = { value: input.value, evidence: input.evidence ?? map[input.assumptionId]?.evidence ?? "", by: ACTOR_NAMES[input.actor] };
  if (c.review[input.country]) delete c.review[input.country][input.assumptionId];
  return s;
}

/** Region's per-assumption review (A8). The overall decision is still accept / reject. */
export function setReview(state: GovState, forecastId: string, input: { actor: ActorId; country: string; assumptionId: string; status: "accepted" | "rejected" | null; comment?: string }): GovState {
  const s = cloneState(state);
  const c = mutable(s, forecastId, input.actor, "A8");
  if (!c) return state;
  c.review[input.country] = { ...(c.review[input.country] ?? {}) };
  if (input.status === null) delete c.review[input.country][input.assumptionId];
  else c.review[input.country][input.assumptionId] = { status: input.status, comment: input.comment ?? c.review[input.country][input.assumptionId]?.comment ?? "" };
  return s;
}

/** Runs the technical QA checks for B5 (model) or A9 (consolidation) and stores the results. */
export function runChecks(state: GovState, forecastId: string, input: { actor: ActorId; step: "B5" | "A9" }): GovState {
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

export function requestRegionInput(state: GovState, forecastId: string, input: { actor: ActorId; product: string; region: string; feedbackRequest: string; day?: number }): GovState {
  if (input.actor !== "accountable") return state;
  const s = cloneState(state);
  const c = s.cases[forecastId];
  if (!c || c.lifecycle === "afterL3") return state;
  if (input.day !== undefined) s.day = input.day;
  s.seq += 1;
  s.caseLog.push({
    id: `CL-${String(s.caseLog.length + 1).padStart(3, "0")}`,
    forecastId,
    archetype: c.archetype,
    product: input.product,
    region: input.region,
    dateShared: s.day,
    initiatedBy: ACTOR_NAMES.accountable,
    feedback: "",
    impact: "",
    status: "WIP",
  });
  const step = c.lifecycle === "initial" ? "I8" : "B10";
  log(s, c, { actor: actorStamp(input.actor), action: `${step} · Region assumption input requested (case by case)`, note: input.feedbackRequest.trim() || undefined, kind: "case-log", stepId: step });
  return s;
}

export function closeCaseLog(state: GovState, caseId: string, input: { actor: ActorId; feedback: string; impact: string; day?: number }): GovState {
  if (input.actor !== "region") return state;
  const s = cloneState(state);
  const row = s.caseLog.find((r) => r.id === caseId);
  if (!row || row.status === "Closed" || !input.feedback.trim()) return state;
  if (input.day !== undefined) s.day = input.day;
  row.feedback = input.feedback.trim();
  row.impact = input.impact.trim() || "None";
  row.status = "Closed";
  const c = s.cases[row.forecastId];
  if (c) log(s, c, { actor: actorStamp(input.actor), action: `Region input provided (${row.id})`, note: row.feedback, kind: "case-log", stepId: c.lifecycle === "initial" ? "I8" : "B10" });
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
      if (step.id === "A10") {
        const roles = rolesFor(actor, c.lifecycle);
        if (roles.includes("forecast-owner") && !c.handshake.global) tasks.push({ forecastId: c.forecastId, stepId: "A10", phase: c.phase, title: "A10 · Global confirms", hint: "Handshake: record Global's confirmation and rationale", tone: "action" });
        if (roles.includes("aor") && !c.handshake.region) tasks.push({ forecastId: c.forecastId, stepId: "A11", phase: c.phase, title: "A11 · Region confirms", hint: "Handshake: record Region's confirmation and rationale", tone: "action" });
      } else if (canAct(state, c, actor)) {
        tasks.push({ forecastId: c.forecastId, stepId: step.id, phase: c.phase, title: `${step.id} · ${step.label}`, hint: step.detail, tone: "action" });
      }
    } else if (c.lifecycle !== "initial") {
      if (actor === "accountable" && c.lifecycle === "beforeL3") tasks.push({ forecastId: c.forecastId, stepId: null, phase: c.lifecycle, title: "Mark L-3 reached or start an update cycle", hint: "No cycle in progress", tone: "start" });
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
