// Regression tests for the governance engine. Run with: npm run test:governance
// No framework: a tiny harness, so the suite has no extra dependencies beyond esbuild (used to bundle it).

import { seedState, walkthroughStart } from "@/lib/governance/seed";
import { whyCannotAct, whyCannotMarkL3, whyCannotStartCycle, newCase, initialState } from "@/lib/governance/engine";
import { gatingMatrix } from "@/lib/governance/gating-matrix";
import { STEPS as FLOW_STEPS } from "@/lib/governance/flow";
import { requirements as stepRequirements } from "@/lib/governance/step-rules";
import { aggregate, buildPeriods, expandedFor, reconciles, sharesAddUp, spread, visibleColumns } from "@/lib/granularity";
import * as Engine from "@/lib/governance/engine";
import { sensitivityTornado, FORECAST_CASES } from "@/lib/scenario-comparison-data";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  ACTIVE_ACTORS,
  DEFAULT_WINDOW_DAYS,
  act,
  advanceClock,
  canAct,
  challenge,
  closeCaseLog,
  confirmHandshake,
  deadlineDelayDays,
  fillStep,
  formatDay,
  markL3,
  overrideDeadline,
  recordNotAligned,
  requestRegionInput,
  runChecks,
  setAiMode,
  setDraft,
  setInput,
  setProfile,
  setProposal,
  setReview,
  setSetting,
  startCycle,
  stepOf,
  tasksFor,
  type GovState,
} from "@/lib/governance/engine";
import { rolesFor, ROLES, STEPS, type ActorId } from "@/lib/governance/flow";
import { beatsFor, WALKTHROUGH_FORECAST as WT, type Beat } from "@/lib/governance/walkthrough";
import { blockers, changedRows, requirements } from "@/lib/governance/step-rules";
import { STEP_GUIDE } from "@/lib/governance/step-guide";
import { OPEN_QUERIES } from "@/lib/governance/open-queries";
import { ASSUMPTION_MAP, COUNTRY_MAP, impactOf } from "@/lib/governance/assumptions";
import { FORECASTS } from "@/lib/forecast-data";

let pass = 0;
let fail = 0;
const failures: string[] = [];
function test(name: string, fn: () => void) {
  try {
    fn();
    pass++;
  } catch (e) {
    fail++;
    failures.push(`${name}: ${(e as Error).message}`);
  }
}
const eq = (got: unknown, want: unknown, msg = "") => {
  if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${msg} got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
};
const ok = (v: unknown, msg: string) => {
  if (!v) throw new Error(msg);
};

const step = (s: GovState, id: string) => s.cases[id].stepId;
const go = (s: GovState, id: string, actor: ActorId, actionId: string, extra: { note?: string; days?: number } = {}) =>
  act(s, id, { actor, actionId, autofill: true, ...extra });
/** From the CoE baseline (A4) through Region's assessment (A5) and the Country input decision (A6) to the Country team (A7). */
const toA7 = (s: GovState, id: string) => go(go(go(s, id, "fc-coe", "next"), id, "region", "next"), id, "region", "yes");
const ACTORS = ACTIVE_ACTORS;

/** Performs a walkthrough beat the way the story bar does. */
function perform(s: GovState, id: string, b: Beat): GovState {
  const p = b.perform!;
  switch (p.kind) {
    case "act": return act(s, id, { actor: b.actor, actionId: p.actionId, note: p.note, days: p.days, autofill: true });
    case "confirm": return confirmHandshake(s, id, { actor: b.actor, side: p.side, note: p.note });
    case "advance": return advanceClock(s, p.days);
    case "start": return startCycle(s, id, { actor: b.actor });
    case "l3": return markL3(s, id, { actor: b.actor });
    case "fill": return fillStep(s, id, { actor: b.actor });
    case "deadline": return overrideDeadline(s, id, { actor: b.actor, days: p.days, note: p.note });
  }
}

// ---------------------------------------------------------------- seed

test("seed: six forecasts sit at the intended steps", () => {
  const s = seedState();
  eq(Object.keys(s.cases).length, FORECASTS.length);
  eq(
    ["sdz-ustekinumab", "sdz-denosumab", "sdz-edaravone", "sdz-liraglutide", "sdz-aflibercept", "sdz-daptomycin"].map((id) => step(s, id)),
    ["A8", "A11", "B2", "A4", "A9", "I3"],
  );
});

test("seed: versions carry net sales, scenarios and an archive date", () => {
  const s = seedState();
  for (const c of Object.values(s.cases)) {
    eq(c.versions.length, c.version, `${c.forecastId} version count`);
    c.versions.forEach((v, i) => {
      eq(v.n, i + 1);
      ok(v.scenarios.length === 3, "scenarios travel with the version (Q7)");
      ok(v.archivedDay !== undefined, "published versions are archived in SANITY");
    });
    if (c.version > 0) eq(c.netSales, c.versions[c.versions.length - 1].netSales);
  }
});

test("every project has a CCO Platform and Product Source (no 'archetype')", () => {
  const s = seedState();
  for (const c of Object.values(s.cases)) ok(c.platform && c.source, `${c.forecastId} profile`);
  ok(!JSON.stringify(s).toLowerCase().includes("archetype"), "the term archetype must not appear in the data");
});

test("state survives a JSON round trip (localStorage persistence)", () => {
  const s = seedState();
  const again = go(JSON.parse(JSON.stringify(s)) as GovState, "sdz-edaravone", "accountable", "yes");
  eq(step(again, "sdz-edaravone"), "B4");
});

test("engine functions never mutate the state they are given", () => {
  const s = seedState();
  const snap = JSON.stringify(s);
  go(s, "sdz-edaravone", "accountable", "yes");
  advanceClock(s, 5);
  challenge(s, "sdz-edaravone", { actor: "accountable", note: "x" });
  eq(JSON.stringify(s), snap);
});

test("dates are written in full", () => {
  eq(formatDay(0), "3 November 2026");
  eq(formatDay(-3), "31 October 2026");
});

// ---------------------------------------------------------------- the full lifecycle, with checks at every step

test("full lifecycle: every step enforces who may act and what must be valid", () => {
  let s = walkthroughStart(seedState(), WT, "full");
  const visited = new Set<string>();
  for (const b of beatsFor("full")) {
    const c = s.cases[WT];
    const st = stepOf(c);
    if (st) {
      visited.add(st.id);
      const allowed = ACTORS.filter((a) => canAct(s, c, a));
      const expected = ACTORS.filter((a) => st.id === "A11" ? ["accountable", "region"].includes(a) : st.also?.includes(a) || rolesFor(a, c.lifecycle).includes(st.role));
      eq([...allowed].sort(), [...expected].sort(), `who can act at ${st.id}`);
      for (const a of ACTORS.filter((x) => !allowed.includes(x))) {
        for (const action of st.actions) ok(act(s, WT, { actor: a, actionId: action.id, autofill: true }) === s, `${a} must not act at ${st.id}`);
      }
      for (const action of st.actions) {
        if (requirements(c, st.id, action.id).length > 0 && blockers(c, st.id, action.id)) {
          ok(act(s, WT, { actor: b.actor, actionId: action.id }) === s, `${st.id}/${action.id} must be blocked until valid`);
        }
      }
    }
    s = perform(s, WT, b);
    ok(b.done!(s.cases[WT]), `beat ${b.id} did not complete`);
  }
  const needed = STEPS.filter((x) => x.kind !== "optional" && x.kind !== "event" && x.kind !== "system" && !["A3", "B3", "A12"].includes(x.id)).map((x) => x.id);
  eq(needed.filter((id) => !visited.has(id)), [], "steps never exercised");
  eq(s.cases[WT].version, 3);
});

test("both walkthrough modes end on the same versions", () => {
  const run = (mode: "full" | "after") => {
    let s = walkthroughStart(seedState(), WT, mode);
    for (const b of beatsFor(mode)) {
      s = perform(s, WT, b);
      ok(b.done!(s.cases[WT]), `${mode}: ${b.id}`);
    }
    return s.cases[WT].versions.map((v) => v.netSales);
  };
  eq(run("full"), run("after"));
});

// ---------------------------------------------------------------- publish, archive and scenarios (Q7)

test("approving pushes the final version to SANITY with the chosen scenarios", () => {
  let s = walkthroughStart(seedState(), WT, "full");
  for (const b of beatsFor("full").slice(0, 6)) s = perform(s, WT, b);
  const c = s.cases[WT];
  eq([c.version, c.stepId], [1, null]);
  const v = c.versions[0];
  eq(v.scenarios.map((x) => x.id), ["base", "upside", "downside"]);
  ok(v.archivedDay !== undefined, "archived");
  ok(c.audit.some((a) => a.action.includes("pushed to SANITY")) && c.audit.some((a) => a.action.includes("stored in SANITY")), "both steps logged");
});

test("the aligned version is marked aligned; the archive follows the notification", () => {
  let s = seedState();
  const id = "sdz-denosumab";
  s = confirmHandshake(s, id, { actor: "region", side: "region", note: "ok" });
  const c = s.cases[id];
  eq(c.stepId, "A13");
  eq(c.versions[c.versions.length - 1].aligned, true);
  eq(c.versions[c.versions.length - 1].archivedDay, undefined, "not archived until after the notification");
  s = go(s, id, "accountable", "next");
  eq([s.cases[id].stepId, s.cases[id].versions[s.cases[id].versions.length - 1].archivedDay !== undefined], [null, true]);
});

// ---------------------------------------------------------------- reject loops and decisions

test("I6 reject returns to I3 with no version published, and needs a rationale", () => {
  let s = seedState();
  const id = "sdz-daptomycin";
  s = go(s, id, "fc-coe", "next");
  s = go(s, id, "fc-coe", "next");
  s = go(s, id, "accountable", "next");
  s = go(s, id, "accountable", "next");
  eq(step(s, id), "I6");
  ok(act(s, id, { actor: "accountable", actionId: "reject", autofill: true }) === s, "reject without rationale must be blocked");
  s = go(s, id, "accountable", "reject", { note: "Method needs revisiting" });
  eq([step(s, id), s.cases[id].version], ["I3", 0]);
});

test("B7 reject returns to B4; approve publishes the next version", () => {
  let s = seedState();
  const id = "sdz-edaravone";
  for (const [a, x] of [["accountable", "yes"], ["fc-coe", "next"], ["fc-coe", "next"], ["accountable", "next"]] as const) s = go(s, id, a, x);
  eq(step(s, id), "B7");
  eq(step(go(s, id, "accountable", "reject", { note: "Too aggressive" }), id), "B4");
  const done = go(s, id, "accountable", "approve");
  eq([step(done, id), done.cases[id].version], [null, 2]);
});

test("A9: one rejected assumption sends the submission back to A8; accept needs every row accepted", () => {
  const s = seedState();
  const id = "sdz-aflibercept";
  ok(act(s, id, { actor: "region", actionId: "accept" }) === s, "accept before reviewing must be blocked");
  const rej = go(s, id, "region", "reject");
  eq(step(rej, id), "A8");
  ok(blockers(rej.cases[id], "A8", "next"), "resubmitting without editing the rejected row must be blocked");
  const rejected = Object.entries(rej.cases[id].review).flatMap(([k, m]) => Object.entries(m).filter(([, v]) => v.status === "rejected").map(([a]) => [k, a] as const))[0];
  let r2 = setProposal(rej, id, { actor: "country-colead", country: rejected[0], assumptionId: rejected[1], value: 41, evidence: "Tender dossier attached" });
  eq(blockers(r2.cases[id], "A8", "next"), null);
  r2 = go(r2, id, "country", "next");
  r2 = go(r2, id, "region", "accept");
  eq(step(r2, id), "A10");
  const mixed = setReview(s, id, { actor: "region", country: "DE", assumptionId: "tender-discount", status: "rejected", comment: "no" });
  ok(blockers(mixed.cases[id], "A9", "accept"), "accept must be blocked with a rejected row");
});

test("confirm as is (B3 / A3) records a reason and creates no new version", () => {
  let s = seedState();
  const id = "sdz-edaravone";
  eq(step(s, id), "B2");
  s = go(s, id, "accountable", "no");
  const v = s.cases[id].version;
  ok(act(s, id, { actor: "accountable", actionId: "next" }) === s, "needs a reason");
  s = go(s, id, "accountable", "next", { note: "No material change" });
  eq([step(s, id), s.cases[id].version], [null, v]);
  // After L-3: A1 request, A2 "Update?" no -> A3 confirm as is
  s = markL3(s, id, { actor: "accountable" });
  s = startCycle(s, id, { actor: "accountable" });
  s = go(s, id, "accountable", "next");
  s = go(s, id, "accountable", "no");
  eq(step(s, id), "A3");
  s = go(s, id, "accountable", "next", { note: "Unchanged" });
  eq([step(s, id), s.cases[id].version], [null, v]);
});

// ---------------------------------------------------------------- roles, cycles, L-3, challenge

test("only authorised actors can start a cycle; only the Owner can mark L-3", () => {
  let s = seedState();
  const id = "sdz-edaravone";
  s = go(s, id, "accountable", "no");
  s = go(s, id, "accountable", "next", { note: "ok" });
  eq(step(s, id), null);
  for (const a of ["fc-coe", "country", "country-colead", "audience", "governance"] as ActorId[]) ok(startCycle(s, id, { actor: a }) === s, `${a} must not start a cycle`);
  ok(markL3(s, id, { actor: "region" }) === s, "Region must not mark L-3 on a Global-owned project");
  const l3 = markL3(s, id, { actor: "accountable" });
  eq(l3.cases[id].lifecycle, "afterL3");
  ok(l3.cases[id].holders.aor[0].includes("Region"), "Assumption Reviewer passes to Region");
  ok(markL3(l3, id, { actor: "accountable" }) === l3, "L-3 can only be marked once");
  for (const a of ["accountable", "stakeholders", "region"] as ActorId[]) ok(startCycle(l3, id, { actor: a }) !== l3, `${a} may start a cycle`);
});

test("Global challenge is logged without moving the case and is Owner-only", () => {
  const s = seedState();
  const id = "sdz-ustekinumab";
  const c = challenge(s, id, { actor: "accountable", note: "Revisit the tender assumption" });
  eq(step(c, id), step(s, id));
  eq(c.cases[id].audit.length, s.cases[id].audit.length + 1);
  ok(challenge(s, id, { actor: "region", note: "x" }) === s, "only Global may challenge");
});

test("Q4: on a regional Generics and AI BD project the Region is the Forecast Owner", () => {
  let s = walkthroughStart(seedState(), WT, "full");
  s = setProfile(s, WT, { platform: "generics-ai", source: "bd" });
  s = setInput(s, WT, { actor: "accountable", step: "I1", key: "regional", value: true });
  s = go(s, WT, "accountable", "next");
  const c = s.cases[WT];
  eq(c.regionOwned, true);
  eq(step(s, WT), "I2");
  ok(canAct(s, c, "region") && !canAct(s, c, "accountable"), "Region, not Global, acts as Forecast Owner");
  ok(c.holders["forecast-owner"][0].includes("Region"), "role holder shows the Region");
  const g = go(setInput(walkthroughStart(seedState(), WT, "full"), WT, { actor: "accountable", step: "I1", key: "regional", value: true }), WT, "accountable", "next");
  ok(!g.cases[WT].regionOwned, "the exception only applies to Generics and AI BD");
});

// ---------------------------------------------------------------- Country steps, Q1 and Q8

test("A4 baseline notifies Countries automatically (A4a) and creates a default deadline", () => {
  let s = seedState();
  const id = "sdz-liraglutide";
  eq(step(s, id), "A4");
  s = go(s, id, "fc-coe", "next");
  const c = s.cases[id];
  eq(c.stepId, "A5");
  eq(c.countries, ["DE", "FR", "IT"]);
  ok(c.holders["country-lead"].length === 3 && c.holders["country-coleads"].length > 0, "Editor Leads and Co-leads created");
  eq(c.deadline!.dueDay - c.deadline!.setDay, DEFAULT_WINDOW_DAYS);
  ok(c.deadline!.requestedBy.startsWith("Default"), "default until the Country team proposes");
  ok(c.audit.some((a) => a.action.includes("Countries notified automatically")), "notification logged");
});

test("A5 and A6: Region assesses, then decides whether Country input is needed", () => {
  let s = seedState();
  const id = "sdz-liraglutide";
  s = go(s, id, "fc-coe", "next");
  eq(step(s, id), "A5");
  ok(act(s, id, { actor: "country-colead", actionId: "next", autofill: true }) === s, "only Region acts on A5");
  ok(act(s, id, { actor: "region", actionId: "next" }) === s, "A5 needs an impact assessment");
  s = go(s, id, "region", "next");
  eq(step(s, id), "A6");
  ok(act(s, id, { actor: "region", actionId: "yes" }) === s, "A6 needs a reason");
  eq(step(go(s, id, "region", "yes"), id), "A7");
  const no = go(s, id, "region", "no");
  eq(step(no, id), "A10");
  ok(no.cases[id].audit.some((a) => a.stepId === "A6"), "the decision is logged");
});

test("A6 no: straight to technical QA, then the handshake, with no Country edits", () => {
  let s = seedState();
  const id = "sdz-liraglutide";
  s = go(go(go(s, id, "fc-coe", "next"), id, "region", "next"), id, "region", "no");
  eq(step(s, id), "A10");
  eq(Object.keys(s.cases[id].proposals).flatMap((k) => Object.keys(s.cases[id].proposals[k])).length, 0);
  s = act(s, id, { actor: "fc-coe", actionId: "next", autofill: true });
  eq(step(s, id), "A11");
});

test("Q1: the Country team proposes the date; the Forecast Owner can modify or negotiate", () => {
  let s = seedState();
  const id = "sdz-liraglutide";
  s = toA7(s, id);
  s = act(s, id, { actor: "country-colead", actionId: "next", autofill: true, days: 7 });
  const d = s.cases[id].deadline!;
  eq(d.dueDay - d.setDay, 7);
  ok(d.requestedBy.includes("Matteo"), "requester recorded");
  ok(overrideDeadline(s, id, { actor: "country", days: 3 }) === s, "only the Owner negotiates");
  ok(overrideDeadline(s, id, { actor: "accountable", days: 0 }) === s, "needs a positive number of days");
  const agreed = overrideDeadline(s, id, { actor: "accountable", days: 9, note: "SMEs need time" });
  eq(agreed.cases[id].deadline!.dueDay - d.setDay, 9);
  ok(agreed.cases[id].deadline!.agreedBy!.includes("Nalina"), "agreement recorded");
});

test("Q8: lead-only by default; any Co-lead when switched", () => {
  let s = seedState();
  const id = "sdz-ustekinumab";
  eq(step(s, id), "A8");
  s = fillStep(s, id, { actor: "country-colead" });
  ok(act(s, id, { actor: "country-colead", actionId: "next" }) === s, "Co-lead cannot submit by default");
  eq(step(act(setSetting(s, "q8", "any"), id, { actor: "country-colead", actionId: "next" }), id), "A9");
  eq(step(act(s, id, { actor: "country", actionId: "next" }), id), "A9");
});

test("A7 needs SME input and a proposed date before A8", () => {
  let s = seedState();
  const id = "sdz-liraglutide";
  s = toA7(s, id);
  eq(step(s, id), "A7");
  ok(act(s, id, { actor: "country-colead", actionId: "next" }) === s, "blocked without SME input");
  eq(step(go(s, id, "country-colead", "next"), id), "A8");
});

// ---------------------------------------------------------------- the handshake (Q5)

test("Q5: alignment is required: both confirm with a rationale; there is no override", () => {
  const seeded = seedState();
  const id = "sdz-denosumab";
  eq(step(seeded, id), "A11");
  const s: GovState = { ...seeded, cases: { ...seeded.cases, [id]: { ...seeded.cases[id], handshake: { global: false, region: false, notes: [] } } } };
  const one = confirmHandshake(s, id, { actor: "region", side: "region", note: "agree" });
  eq(step(one, id), "A11");
  eq(step(confirmHandshake(one, id, { actor: "accountable", side: "global", note: "ok" }), id), "A13");
  ok(confirmHandshake(s, id, { actor: "country", side: "region", note: "x" }) === s, "non-holder cannot confirm");
  ok(confirmHandshake(s, id, { actor: "region", side: "region", note: " " }) === s, "rationale required");
  const open = recordNotAligned(s, id, { actor: "accountable", note: "Price assumption still open" });
  eq(step(open, id), "A11");
  eq([open.cases[id].handshake.global, open.cases[id].handshake.region], [false, false]);
  ok(open.cases[id].audit.some((a) => a.action.includes("Alignment not yet reached")), "recorded");
  ok(recordNotAligned(s, id, { actor: "country", note: "x" }) === s, "only the two sides can record it");
  ok(!("resolveDeadlock" in Engine), "no last-say override exists");
});

// ---------------------------------------------------------------- deadlines

test("deadline: reminders D-3..D-1, escalation on D+1, nothing once input is received", () => {
  let s = seedState();
  const id = "sdz-liraglutide";
  s = toA7(s, id);
  s = act(s, id, { actor: "country-colead", actionId: "next", autofill: true, days: 4 });
  const due = s.cases[id].deadline!.dueDay;
  let t = advanceClock(s, due - 3 - s.day);
  eq(t.cases[id].deadline!.remindersSent, [3]);
  t = advanceClock(t, 2);
  eq(t.cases[id].deadline!.remindersSent, [3, 2, 1]);
  ok(!t.cases[id].deadline!.escalation, "no escalation before the due date passes");
  t = advanceClock(t, 2);
  ok(t.cases[id].deadline!.escalation, "escalates after the due date");
  ok(deadlineDelayDays(t.cases[id].deadline!, t.day) >= 1, "delay recorded");
  let r = go(s, id, "country-colead", "next");
  r = go(r, id, "country", "next");
  r = advanceClock(r, 30);
  ok(!r.cases[id].deadline!.escalation, "received input must not escalate");
});

// ---------------------------------------------------------------- shared file, versions and the money maths

test("proposals: only notified countries, only at A8, only authorised; editing clears review", () => {
  const s = seedState();
  const id = "sdz-ustekinumab";
  const base = { country: "DE", assumptionId: "retail-share", value: 35, evidence: "e" } as const;
  ok(setProposal(s, id, { actor: "accountable", ...base }) === s, "Owner cannot edit the local copy");
  ok(setProposal(s, id, { actor: "country-colead", ...base, country: "ES" }) === s, "country not notified");
  eq(setProposal(s, id, { actor: "country-colead", ...base }).cases[id].proposals.DE["retail-share"].value, 35);
  const a8 = seedState();
  const reviewed = setReview(a8, "sdz-aflibercept", { actor: "region", country: "DE", assumptionId: "retail-share", status: "accepted" });
  ok(reviewed.cases["sdz-aflibercept"].review.DE["retail-share"], "reviewed");
  ok(setReview(a8, "sdz-aflibercept", { actor: "country", country: "DE", assumptionId: "retail-share", status: "accepted" }) === a8, "only the reviewer reviews");
});

test("version maths: net sales moves by the accepted, weighted impacts only", () => {
  let s = seedState();
  const id = "sdz-aflibercept";
  const c0 = s.cases[id];
  const rows = changedRows(c0);
  s = go(s, id, "region", "accept");
  s = toA7(s, id);
  const expectedDelta = rows.reduce((sum, r) => sum + impactOf(ASSUMPTION_MAP[r.id], c0.assumptions[r.id], r.prop.value, COUNTRY_MAP[r.country].weight), 0);
  s = confirmHandshake(s, id, { actor: "accountable", side: "global", note: "ok" });
  s = confirmHandshake(s, id, { actor: "region", side: "region", note: "ok" });
  const c = s.cases[id];
  eq(c.version, c0.version + 1);
  ok(Math.abs(c.netSales - (c0.netSales + expectedDelta)) < 0.2, `net sales ${c.netSales} vs expected ${c0.netSales + expectedDelta}`);
  ok(Object.keys(c.overrides).length > 0, "accepted proposals become country overrides");
  eq([Object.keys(c.proposals).length, Object.keys(c.draft).length], [0, 0], "working data cleared after publishing");
});

test("B4 draft changes feed the published version; only the CoE edits global assumptions", () => {
  const s = seedState();
  const id = "sdz-edaravone";
  let t = go(s, id, "accountable", "yes");
  t = setDraft(t, id, { actor: "fc-coe", assumptionId: "market-growth", value: 3.2, note: "Updated volume trend" });
  ok(Object.keys(t.cases[id].draft).length === 1, "draft stored");
  t = setDraft(t, id, { actor: "fc-coe", assumptionId: "market-growth", value: t.cases[id].assumptions["market-growth"] });
  eq(Object.keys(t.cases[id].draft).length, 0, "restoring the baseline clears the change");
  ok(setDraft(t, id, { actor: "accountable", assumptionId: "market-growth", value: 1 }) === t, "Owner cannot edit global assumptions");
  ok(act(t, id, { actor: "fc-coe", actionId: "next" }) === t, "no change means no submit");
});

test("QA checks must pass before B5 / A10 submit; running them stores results", () => {
  let s = seedState();
  const id = "sdz-edaravone";
  s = go(s, id, "accountable", "yes");
  s = toA7(s, id);
  eq(step(s, id), "B5");
  ok(act(s, id, { actor: "fc-coe", actionId: "next" }) === s, "blocked before running checks");
  const ran = runChecks(s, id, { actor: "fc-coe", step: "B5" });
  eq(step(act(ran, id, { actor: "fc-coe", actionId: "next" }), id), "B6");
  ok(runChecks(s, id, { actor: "accountable", step: "B5" }) === s, "only the CoE runs them");
});

test("I1 sets the project profile and I2 names the role holders", () => {
  let s = walkthroughStart(seedState(), WT, "full");
  s = setInput(s, WT, { actor: "accountable", step: "I1", key: "platform", value: "generics-ai" });
  s = setInput(s, WT, { actor: "accountable", step: "I1", key: "source", value: "in-house" });
  s = go(s, WT, "accountable", "next");
  eq([s.cases[WT].platform, s.cases[WT].source], ["generics-ai", "in-house"]);
  s = setInput(s, WT, { actor: "accountable", step: "I2", key: "owner", value: "Shekhar Raghupati" });
  s = setInput(s, WT, { actor: "accountable", step: "I2", key: "coowner", value: "Anjali M." });
  s = act(s, WT, { actor: "accountable", actionId: "next", note: "assigned" });
  eq(s.cases[WT].holders["forecast-owner"], ["Shekhar Raghupati"]);
  eq(s.cases[WT].holders.coe[0], "Anjali M.");
  ok(setInput(s, WT, { actor: "country", step: "I3", key: "method", value: "x" }) === s, "wrong role cannot write inputs");
});

// ---------------------------------------------------------------- case log (Q9), profile, queues, AI mode

test("case log: Owner raises (before L-3 only); Region answers; US and Canada answer directly (Q9)", () => {
  let s = seedState();
  const before = s.caseLog.length;
  ok(requestRegionInput(s, "sdz-ustekinumab", { actor: "accountable", product: "p", region: "r", feedbackRequest: "" }) === s, "not available after L-3");
  ok(requestRegionInput(s, "sdz-edaravone", { actor: "region", product: "p", region: "r", feedbackRequest: "" }) === s, "only the Owner raises requests");
  s = requestRegionInput(s, "sdz-edaravone", { actor: "accountable", product: "SDZ-Edaravone", region: "Western & Central Europe", feedbackRequest: "pricing" });
  s = requestRegionInput(s, "sdz-edaravone", { actor: "accountable", product: "SDZ-Edaravone", region: "United States", feedbackRequest: "pricing" });
  eq(s.caseLog.length, before + 2);
  const [region, direct] = s.caseLog.slice(-2);
  eq([region.direct ?? false, direct.direct], [false, true]);
  ok(closeCaseLog(s, region.id, { actor: "accountable", feedback: "x", impact: "y" }) === s, "only Region closes a regional request");
  ok(closeCaseLog(s, region.id, { actor: "country", feedback: "x", impact: "y" }) === s, "a Country cannot close a regional request");
  ok(closeCaseLog(s, region.id, { actor: "region", feedback: " ", impact: "" }) === s, "feedback required");
  eq(closeCaseLog(s, region.id, { actor: "region", feedback: "Lower tender prices", impact: "-2 pts" }).caseLog.find((r) => r.id === region.id)!.status, "Closed");
  ok(closeCaseLog(s, direct.id, { actor: "region", feedback: "x", impact: "y" }) === s, "Region does not answer for a direct market");
  eq(closeCaseLog(s, direct.id, { actor: "country", feedback: "US view", impact: "none" }).caseLog.find((r) => r.id === direct.id)!.status, "Closed");
});

test("project profile can change and is logged", () => {
  const s = seedState();
  const t = setProfile(s, "sdz-edaravone", { platform: "glp1" });
  eq(t.cases["sdz-edaravone"].platform, "glp1");
  ok(setProfile(t, "sdz-edaravone", { platform: "glp1" }) === t, "no change is a no-op");
});

test("task queues follow roles; the read-only Audience has none", () => {
  const s = seedState();
  ok(tasksFor(s, "accountable").some((t) => t.forecastId === "sdz-edaravone"), "Owner has the B2 decision");
  ok(tasksFor(s, "fc-coe").some((t) => t.forecastId === "sdz-daptomycin"), "CoE has I3");
  ok(tasksFor(s, "country-colead").some((t) => t.forecastId === "sdz-ustekinumab"), "Co-lead has A8");
  eq(tasksFor(s, "audience"), []);
  eq(tasksFor(s, "governance"), []);
});

test("AI degraded mode: logged on active cases, needs Owner acknowledgement before approval", () => {
  let s = seedState();
  const id = "sdz-edaravone";
  for (const [a, x] of [["accountable", "yes"], ["fc-coe", "next"], ["fc-coe", "next"], ["accountable", "next"]] as const) s = go(s, id, a, x);
  eq(step(s, id), "B7");
  const before = s.cases[id].audit.length;
  s = setAiMode(s, "degraded");
  eq(s.cases[id].ai, "degraded");
  ok(s.cases[id].audit.length === before + 1, "incident logged");
  ok(act(s, id, { actor: "accountable", actionId: "approve" }) === s, "approval blocked without acknowledgement");
  s = setInput(s, id, { actor: "accountable", step: "B7", key: "ackDegraded", value: true });
  eq(step(act(s, id, { actor: "accountable", actionId: "approve" }), id), null);
  ok(act(setAiMode(s, "normal"), id, { actor: "accountable", actionId: "approve" }) !== s, "normal mode needs no acknowledgement");
});

test("AI degraded mode: Global must acknowledge before confirming the handshake", () => {
  let s = setAiMode(seedState(), "degraded");
  const id = "sdz-denosumab";
  s = { ...s, cases: { ...s.cases, [id]: { ...s.cases[id], handshake: { global: false, region: false, notes: [] } } } };
  ok(confirmHandshake(s, id, { actor: "accountable", side: "global", note: "ok" }) === s, "blocked without acknowledgement");
  eq(step(confirmHandshake(confirmHandshake(s, id, { actor: "accountable", side: "global", note: "ok", ack: true }), id, { actor: "region", side: "region", note: "ok" }), id), "A13");
});

// ---------------------------------------------------------------- definitions

test("every flow step has a purpose text and a definition; the SME answers are recorded", () => {
  for (const st of STEPS) {
    ok(st.label && st.detail, `${st.id} has label and detail`);
    if (st.kind !== "event" && st.kind !== "optional" && st.id !== "A12") ok(STEP_GUIDE[st.id]?.purpose, `${st.id} has a guide`);
    if (st.kind !== "optional" && st.kind !== "event" && st.kind !== "system") ok(st.actions.length > 0 || st.id === "A11" || st.id === "A12", `${st.id} has actions`);
    if (st.kind === "system") ok(st.effect, `${st.id} system step names its effect`);
  }
  eq(OPEN_QUERIES.filter((q) => q.status === "Open").map((q) => q.id), []);
  for (const q of OPEN_QUERIES.filter((x) => x.status === "Answered")) ok(q.answer, `${q.id} keeps the SME answer`);
});

// ---------------------------------------------------------------- gating reasons (5.9)

test("gating: every refusal has a plain reason", () => {
  const st = initialState();
  const c = newCase("g", { platform: "biosimilars", source: "in-house" }, 400);
  c.lifecycle = "afterL3"; c.phase = "afterL3"; c.stepId = "A9";
  eq(whyCannotAct(st, c, "region", "accept"), null);
  ok(/belongs to .*Assumption Reviewer/.test(whyCannotAct(st, c, "fc-coe", "accept") ?? ""), "wrong persona gets a reason naming who holds the task");
  ok(/not available at this step/.test(whyCannotAct(st, c, "region", "nonsense") ?? ""), "unknown action has a reason");
  c.stepId = "A8";
  ok(/Editor Lead can submit/.test(whyCannotAct(st, c, "country-colead", "next") ?? ""), "Q8 gate has a reason");
  eq(whyCannotAct(st, c, "country", "next"), null);
  c.stepId = null;
  ok(/no task in progress/i.test(whyCannotAct(st, c, "region", "accept") ?? ""), "idle case has a reason");
});

test("gating: update cycle and L-3 gates give reasons and match the engine", () => {
  const c = newCase("g2", { platform: "biosimilars", source: "in-house" }, 400);
  c.lifecycle = "initial";
  ok(/still being created/.test(whyCannotStartCycle(c, "accountable") ?? ""), "no cycle during Initial");
  c.lifecycle = "beforeL3";
  c.stepId = null;
  eq(whyCannotStartCycle(c, "accountable"), null);
  eq(whyCannotStartCycle(c, "stakeholders"), null);
  ok(/Only the Forecast Owner, authorised stakeholders or Region/.test(whyCannotStartCycle(c, "audience") ?? ""), "audience cannot request");
  c.stepId = "B4";
  ok(/already running \(step B4\)/.test(whyCannotStartCycle(c, "accountable") ?? ""), "no second cycle");
  ok(/running \(step B4\)/.test(whyCannotMarkL3(c, "accountable") ?? ""), "no L-3 mid-cycle");
  c.stepId = null;
  eq(whyCannotMarkL3(c, "accountable"), null);
  ok(/Only the Forecast Owner can mark L-3/.test(whyCannotMarkL3(c, "region") ?? ""), "only the owner marks L-3");
  c.lifecycle = "afterL3";
  ok(/already been reached/.test(whyCannotMarkL3(c, "accountable") ?? ""), "L-3 cannot be marked twice");
  // The engine refuses exactly when a reason exists.
  const s = seedState();
  const id = Object.keys(s.cases).find((k) => s.cases[k].stepId === null && s.cases[k].lifecycle === "beforeL3");
  if (id) {
    ok(Engine.markL3(s, id, { actor: "region" }) === s, "engine refuses L-3 for Region");
    ok(Engine.markL3(s, id, { actor: "accountable" }) !== s, "engine allows L-3 for the owner");
    ok(Engine.startCycle(s, id, { actor: "audience" }) === s, "engine refuses a request from the audience");
  }
});

test("gating: the state and action matrix covers every step and agrees with canAct", () => {
  const rows = gatingMatrix();
  eq(rows.length, FLOW_STEPS.length);
  for (const r of rows) {
    const step = FLOW_STEPS.find((x) => x.id === r.stepId)!;
    eq(r.actions.length, step.actions.length, `${r.stepId} actions`);
  }
  eq([...rows.find((r) => r.stepId === "A8")!.who].sort(), ["country", "country-colead"]);
  eq(rows.find((r) => r.stepId === "A9")!.who, ["region"]);
});

// ---------------------------------------------------------------- messages (5.15)

test("messages: every requirement hint says what is wrong and what to do, in plain words", () => {
  const seen = new Set<string>();
  for (const stp of FLOW_STEPS) {
    const c = newCase("m", { platform: "biosimilars", source: "in-house" }, 400);
    c.lifecycle = stp.phase; c.phase = stp.phase; c.stepId = stp.id;
    for (const a of stp.actions) for (const r of stepRequirements(c, stp.id, a.id)) {
      if (seen.has(r.hint)) continue;
      seen.add(r.hint);
      ok(/^[A-Z][^.]*\. [A-Z][^.]*\.$/.test(r.hint), `two sentences, problem then action: "${r.hint}"`);
      ok(r.hint.length <= 140, `short enough to read at a glance: "${r.hint}"`);
      ok(!/\b(AOR|engine|null|undefined|Q\d)\b/.test(r.hint), `no jargon or codes: "${r.hint}"`);
    }
  }
  ok(seen.size >= 25, "the catalogue is not empty");
});

// ---------------------------------------------------------------- progressive granularity (5.11)

test("granularity: a summary is always made from its detail", () => {
  eq(aggregate([10, 20, 30], "sum"), 60);
  eq(aggregate([90, 70], "avg"), 80);
  eq(aggregate([100, 50], "avg", [3, 1]), 87.5);
  eq(aggregate([], "sum"), 0);
});

test("granularity: spreading a summary keeps the shape of the detail and reconciles", () => {
  const out = spread([10, 20, 30], 120, "sum");
  eq(out, [20, 40, 60]);
  ok(reconciles(120, out, "sum").ok, "spread detail adds to the new total");
  ok(reconciles(90, spread([60, 80], 90, "avg"), "avg").ok, "spread rates average to the new value");
  eq(spread([0, 0, 0], 90, "avg"), [90, 90, 90]);
  eq(spread([0, 0], 100, "sum", [3, 1]), [75, 25]);
  const byCountry = spread([0, 0, 0, 0, 0], 400, "sum", [0.3, 0.25, 0.18, 0.15, 0.12]);
  eq(byCountry, [120, 100, 72, 60, 48]);
  ok(reconciles(400, byCountry, "sum").ok, "countries add up to the global total");
});

test("granularity: expanding and collapsing time never changes a value", () => {
  const p = buildPeriods(24);
  eq(p.map((y) => y.key), ["2026", "2027"]);
  eq(p[0].children.map((q) => q.key), ["2026-Q1", "2026-Q2", "2026-Q3", "2026-Q4"]);
  eq(visibleColumns(p, new Set()).length, 2);
  eq(visibleColumns(p, expandedFor(p, "quarter")).length, 2 + 8);
  eq(visibleColumns(p, expandedFor(p, "month")).length, 2 + 8 + 24);
  const short = buildPeriods(5);
  eq(short[0].months, [0, 1, 2, 3, 4]);
  eq(short[0].children.map((q) => q.months.length), [3, 2]);
  const months = Array(24).fill(10);
  months[14] = 22;
  eq(aggregate(p[1].months.map((m) => months[m]), "avg"), 11);
});

test("granularity: a window that starts mid-year uses calendar years and quarters", () => {
  // The forecast window opens in June 2021: a part year first, then whole years, and a part year at the end.
  const p = buildPeriods(120, 2021, 5);
  eq(p.map((y) => y.label), ["2021", "2022", "2023", "2024", "2025", "2026", "2027", "2028", "2029", "2030", "2031"]);
  eq(p[0].months.length, 7);
  eq(p[10].months.length, 5);
  eq(p[0].children.map((q) => q.label), ["Q2 2021", "Q3 2021", "Q4 2021"]);
  eq(p[0].children[0].months.length, 1);
  eq(p.flatMap((y) => y.months).length, 120);
  eq(visibleColumns(p, new Set()).length, 11);
  eq(visibleColumns(p, expandedFor(p, "month")).filter((c) => c.level === "month").length, 120);
  // A June to May window (Year 1 in the month-range chip) spans two calendar years.
  eq(buildPeriods(12, 2021, 5).map((y) => y.months.length), [7, 5]);
});

test("granularity: the three standard input sheets still render the Annual, Quarterly and Monthly grid (5.11)", () => {
  // A redesign of these screens once dropped the grid without any test failing: the library tests do not render screens.
  for (const f of ["market-estimation", "demand-revenue", "market-segmentation"]) {
    const text = readFileSync(join(process.cwd(), "src/components/fx/screens", `${f}.tsx`), "utf8");
    ok(/<GranularMatrix/.test(text), `${f}.tsx must render <GranularMatrix> so the sheet opens at Annual and expands to Quarterly and Monthly`);
  }
});

test("granularity: shares must add to 100", () => {
  ok(sharesAddUp([0.3, 0.25, 0.18, 0.15, 0.12]).ok, "country shares add to 100%");
  ok(!sharesAddUp([0.3, 0.25, 0.18, 0.15, 0.09]).ok, "97% is caught");
  ok(reconciles(100, [60, 40], "sum").ok && !reconciles(100, [60, 30], "sum").ok, "segment shares reconcile to 100");
});

// ---------------------------------------------------------------- personal scenarios (5.12)

const SC_CASE = "sdz-ustekinumab";
/** Everything that makes up the working forecast and the Source of Truth. A personal scenario must leave all of it alone. */
const forecastOf = (st: Engine.GovState) => {
  const c = st.cases[SC_CASE];
  return JSON.stringify({ a: c.assumptions, d: c.draft, v: c.version, n: c.netSales, vs: c.versions, p: c.proposals, r: c.review, o: c.overrides, step: c.stepId, phase: c.phase, cycle: c.cycle, in: c.inputs });
};
const lastScenario = (st: Engine.GovState) => st.cases[SC_CASE].scenarios!.at(-1)!;
const visibleTo = (st: Engine.GovState, who: ActorId) => Engine.scenariosVisibleTo(st.cases[SC_CASE], who).map((x) => x.id);

test("scenarios: saved under the owner's name, dated, and tied to the version it was built from", () => {
  const s0 = seedState();
  const s1 = Engine.saveScenario(s0, SC_CASE, { actor: "fc-coe", name: "  Slower uptake  ", changes: { "peak-share": 18 }, day: 2 });
  const sc = lastScenario(s1);
  eq(sc.owner, "fc-coe");
  eq(sc.name, "Slower uptake");
  eq(sc.status, "private");
  eq(sc.createdDay, 2);
  eq(sc.basedOnVersion, s0.cases[SC_CASE].version);
  ok(sc.ownerStamp.includes("Gaurav Verma") && sc.ownerStamp.includes("CoE / Co-owners"), "stamped with the person and the role");
  eq(sc.changes, { "peak-share": 18 });
});

test("scenarios: a private scenario is invisible to everyone but its owner", () => {
  const s1 = Engine.saveScenario(seedState(), SC_CASE, { actor: "fc-coe", name: "Mine", changes: { "peak-share": 18 } });
  const id = lastScenario(s1).id;
  ok(visibleTo(s1, "fc-coe").includes(id), "the owner sees it");
  for (const other of ["accountable", "region", "country", "country-colead", "stakeholders", "audience", "governance"] as ActorId[]) {
    ok(!visibleTo(s1, other).includes(id), `${other} must not see another user's private scenario`);
  }
});

test("scenarios: private, then submitted, then promoted: visibility follows the status", () => {
  let st = Engine.saveScenario(seedState(), SC_CASE, { actor: "country", name: "Germany what-if", changes: { "time-to-peak": 3 } });
  const id = lastScenario(st).id;
  st = Engine.submitScenario(st, SC_CASE, { actor: "country", scenarioId: id });
  eq(lastScenario(st).status, "submitted");
  ok(visibleTo(st, "accountable").includes(id), "the Forecast Owner sees a submitted scenario");
  ok(!visibleTo(st, "region").includes(id) && !visibleTo(st, "fc-coe").includes(id), "others still do not");
  st = Engine.decideScenario(st, SC_CASE, { actor: "accountable", scenarioId: id, decision: "promote", note: "Worth carrying into the next version" });
  eq(lastScenario(st).status, "promoted");
  ok(visibleTo(st, "region").includes(id) && visibleTo(st, "fc-coe").includes(id), "a promoted scenario is governed and visible to those who work on the forecast");
  ok(!visibleTo(st, "audience").includes(id), "the Audience builds and sees no scenarios");
});

test("scenarios: saving, submitting, promoting, returning and deleting never change the working forecast or the Source of Truth", () => {
  const s0 = seedState();
  const before = forecastOf(s0);
  let st = Engine.saveScenario(s0, SC_CASE, { actor: "country", name: "A", changes: { "peak-share": 15, "tender-discount": 45 } });
  eq(forecastOf(st), before);
  const id = lastScenario(st).id;
  st = Engine.submitScenario(st, SC_CASE, { actor: "country", scenarioId: id });
  eq(forecastOf(st), before);
  st = Engine.decideScenario(st, SC_CASE, { actor: "accountable", scenarioId: id, decision: "return", note: "Not plausible" });
  eq(forecastOf(st), before);
  st = Engine.submitScenario(st, SC_CASE, { actor: "country", scenarioId: id });
  st = Engine.decideScenario(st, SC_CASE, { actor: "accountable", scenarioId: id, decision: "promote", note: "Fine" });
  eq(forecastOf(st), before);
  st = Engine.saveScenario(st, SC_CASE, { actor: "country", name: "B", changes: { "launch-delay": 3 } });
  st = Engine.deleteScenario(st, SC_CASE, { actor: "country", scenarioId: lastScenario(st).id });
  eq(forecastOf(st), before);
});

test("scenarios: only governed moments are logged, and a private save is not one of them", () => {
  const s0 = seedState();
  const audit0 = s0.cases[SC_CASE].audit.length;
  let st = Engine.saveScenario(s0, SC_CASE, { actor: "fc-coe", name: "Quiet", changes: { "peak-share": 20 } });
  eq(st.cases[SC_CASE].audit.length, audit0);
  const id = lastScenario(st).id;
  st = Engine.submitScenario(st, SC_CASE, { actor: "fc-coe", scenarioId: id });
  eq(st.cases[SC_CASE].audit.length, audit0 + 1);
  const entry = st.cases[SC_CASE].audit.at(-1)!;
  eq(entry.kind, "scenario");
  ok(entry.actor.includes("Gaurav Verma") && entry.action.includes("Quiet"), "the log names the person and the scenario");
  st = Engine.decideScenario(st, SC_CASE, { actor: "accountable", scenarioId: id, decision: "promote", note: "Good" });
  eq(st.cases[SC_CASE].audit.length, audit0 + 2);
});

test("scenarios: who may do what", () => {
  const s0 = seedState();
  const ch = { "peak-share": 18 };
  // Building
  for (const who of ["audience", "governance"] as ActorId[]) eq(Engine.saveScenario(s0, SC_CASE, { actor: who, name: "x", changes: ch }), s0);
  eq(Engine.saveScenario(s0, SC_CASE, { actor: "fc-coe", name: "   ", changes: ch }), s0);
  eq(Engine.saveScenario(s0, SC_CASE, { actor: "fc-coe", name: "same as SoT", changes: { "peak-share": s0.cases[SC_CASE].assumptions["peak-share"] } }), s0);
  eq(Engine.saveScenario(s0, SC_CASE, { actor: "fc-coe", name: "unknown", changes: { nonsense: 5 } }), s0);
  // Submitting: only the owner
  const st = Engine.saveScenario(s0, SC_CASE, { actor: "country", name: "Mine", changes: ch });
  const id = lastScenario(st).id;
  eq(Engine.submitScenario(st, SC_CASE, { actor: "accountable", scenarioId: id }), st);
  eq(Engine.deleteScenario(st, SC_CASE, { actor: "accountable", scenarioId: id }), st);
  // Deciding: only the Forecast Owner, only a submitted scenario, only with a rationale
  const sub = Engine.submitScenario(st, SC_CASE, { actor: "country", scenarioId: id });
  eq(Engine.decideScenario(st, SC_CASE, { actor: "accountable", scenarioId: id, decision: "promote", note: "ok" }), st);
  for (const who of ["region", "fc-coe", "country", "stakeholders"] as ActorId[]) eq(Engine.decideScenario(sub, SC_CASE, { actor: who, scenarioId: id, decision: "promote", note: "ok" }), sub);
  eq(Engine.decideScenario(sub, SC_CASE, { actor: "accountable", scenarioId: id, decision: "promote", note: "  " }), sub);
  // A submitted scenario can no longer be deleted by its owner
  eq(Engine.deleteScenario(sub, SC_CASE, { actor: "country", scenarioId: id }), sub);
});

test("scenarios: a promoted personal scenario is offered at Owner review and travels into SANITY with the version", () => {
  let st = walkthroughStart(seedState(), WT, "full");
  st = Engine.saveScenario(st, WT, { actor: "country", name: "Tender squeeze", changes: { "tender-discount": 40 } });
  const id = st.cases[WT].scenarios![0].id;
  ok(!Engine.scenarioOptions(st.cases[WT]).some((o) => o.personal), "a private scenario is not offered");
  st = Engine.submitScenario(st, WT, { actor: "country", scenarioId: id });
  ok(!Engine.scenarioOptions(st.cases[WT]).some((o) => o.personal), "a submitted scenario is not offered");
  st = Engine.decideScenario(st, WT, { actor: "accountable", scenarioId: id, decision: "promote", note: "Worth carrying forward" });
  const opt = Engine.scenarioOption(st.cases[WT], "ps:" + id);
  ok(!!opt && !!opt.personal && opt.label === "Tender squeeze", "a promoted scenario is offered");
  ok(opt!.multiplier < 1, "a deeper tender discount lowers net sales");

  let picked = false;
  for (const b of beatsFor("full").slice(0, 6)) {
    if (!picked && st.cases[WT].stepId === "I5") {
      st = Engine.setInput(st, WT, { actor: "accountable", step: "I5", key: "scenarios", value: ["base", "upside", "ps:" + id] });
      picked = true;
    }
    st = perform(st, WT, b);
  }
  ok(picked, "Owner review was reached");
  const c = st.cases[WT];
  eq(c.version, 1);
  eq(c.versions[0].scenarios.map((x) => x.id), ["base", "upside", "ps:" + id]);
  eq(c.versions[0].scenarios[2].label, "Tender squeeze");
  eq(c.scenarios![0].carriedIn, [1]);
});

test("scenarios: the effect on 2031 net sales is measured from the Source of Truth", () => {
  const c = seedState().cases[SC_CASE];
  const r = Engine.scenarioNetSales(c, { changes: { "peak-share": c.assumptions["peak-share"] - 2 } });
  eq(r.delta, -22);
  eq(r.netSales, Math.round((c.netSales - 22) * 10) / 10);
});

// ---------------------------------------------------------------- SANITY-sourced setup fields are read-only

test("setup: a field sourced from SANITY is locked, so Athena cannot drift from SANITY", () => {
  const form = readFileSync(join(process.cwd(), "src/components/fx/form.tsx"), "utf8");
  ok(form.includes('source === "SANITY"') && form.includes("<fieldset disabled"), "Field must lock every control whose source is SANITY");
  const scope = readFileSync(join(process.cwd(), "src/components/fx/screens/scope.tsx"), "utf8");
  ok(/source=\{f\.source\}/.test(scope), "ScopeFields must pass each field's source to Field, so the lock applies");
  const lifecycle = readFileSync(join(process.cwd(), "src/components/fx/screens/launch-lifecycle.tsx"), "utf8");
  ok(lifecycle.includes("<ScopeFields"), "Launch & Lifecycle must render its fields through ScopeFields");
});

// ---------------------------------------------------------------- accessibility basics (5.16)

test("accessibility: skip link, main landmark and reduced-motion handling stay in place", () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), "utf8");
  for (const f of ["src/components/layout/app-shell.tsx", "src/components/governance/workspace/shell.tsx"]) {
    const text = read(f);
    ok(text.includes("Skip to main content") && text.includes('href="#main-content"'), `${f} must start with a skip link`);
    ok(/<main[^>]*id="main-content"/.test(text), `${f} must have a main landmark that the skip link targets`);
  }
  ok(read("src/app/globals.css").includes("prefers-reduced-motion"), "globals.css must honour the reduced-motion setting");
  ok(read("src/app/login/page.tsx").includes("<h1"), "the sign-in page must have a level-one heading");
  ok(read("src/app/layout.tsx").includes('lang="en"'), "the page language must be declared");
});

// ---------------------------------------------------------------- advanced charts (5.17)

test("tornado: bars are drawn around the Base case and the largest swing comes first", () => {
  for (const [country, year] of [["us", 2030], ["de", 2026], ["jp", 2041]] as const) {
    const bars = sensitivityTornado(country, year);
    ok(bars.length === 4, "four drivers");
    for (const b of bars) {
      ok(b.downsideImpact < 0 && b.upsideImpact > 0, `${b.assumption}: the downside is below Base and the upside above it`);
      ok(Math.abs(b.downsideImpact - (b.downsideSales - b.baseSales) * 1_000_000) < 1, `${b.assumption}: impact is measured from Base`);
    }
    const swings = bars.map((b) => b.upsideSales - b.downsideSales);
    ok(swings.every((x, i) => i === 0 || swings[i - 1] >= x), "sorted by swing, largest first");
  }
});

test("scenarios are named Downside and Upside", () => {
  const names = FORECAST_CASES.map((c) => c.name);
  ok(names.includes("Downside") && names.includes("Upside"), "Downside and Upside exist");
  ok(!names.some((n) => /\b(low|high)\b/i.test(n)), "no scenario is called low or high");
});

// ---------------------------------------------------------------- terminology (WS1 roles workbook and RACI deck)

test("terminology: role, persona and storage names match the WS1 workbook and RACI deck", () => {
  const corpus = JSON.stringify({ steps: FLOW_STEPS, roles: Engine.ACTOR_LABELS, guide: STEP_GUIDE, queries: OPEN_QUERIES, walk: beatsFor("full") });
  const banned: [RegExp, string][] = [
    [/Assumption Owner/, "the role is the Assumption Reviewer"],
    [/Regional Lead|Country Lead|Cross-Functional|Forecasting CoE|Forecasting Center/i, "use CoE / Co-owners, Country Team, Requestor and Assumption Reviewer (Region)"],
    [/\bSanity\b/, "write SANITY in capitals"],
    [/archived in SANITY|Publish V1 in Athena|back-up/, "only final versions are pushed to SANITY; assign primary and bulk-up markets"],
  ];
  for (const [re, why] of banned) {
    const hit = corpus.match(re);
    // Q2 and the Q4 question quote the workbook's own wording about the retired term, so they are exempt from the archetype check only.
    ok(!hit, `"${hit?.[0]}" must not appear: ${why}`);
  }
  eq(Engine.ACTOR_LABELS.accountable, "Forecast Owner");
  eq(Engine.ACTOR_LABELS["fc-coe"], "CoE / Co-owners");
  ok(ROLES_LABELS().includes("SANITY (storage)") && ROLES_LABELS().includes("Region Assumption Input / Editor") && ROLES_LABELS().includes("Country Assumption Editor Lead"), "lane names match the workbook");
});
function ROLES_LABELS(): string[] { return Object.values(ROLES).map((r) => r.label); }

test("terminology: UI source files use the workbook wording", () => {
  const files: string[] = [];
  const walk = (d: string) => { for (const n of readdirSync(d)) { const f = join(d, n); statSync(f).isDirectory() ? walk(f) : /\.(tsx?|mjs)$/.test(n) && files.push(f); } };
  walk(join(process.cwd(), "src"));
  const banned: [RegExp, string][] = [
    [/"Sanity"|\bSanity\b(?! ?[a-z])/, "write SANITY in capitals"],
    [/"In-house Product"|"BD Product"/, "Product Source is In-house or BD"],
    [/Regional team \/ Reviewer|Global team \/ Approver|Global head|Regional head|(?<![A-Za-z_])Approver(?![A-Za-z_])/, "the roles are the Assumption Reviewer (Region) and the Forecast Owner"],
    [/[Aa]rchived in SANITY/, "final versions are stored in SANITY, not archived"],
    [/options: \["Base", "Low", "High"\]/, "scenarios are Base, Upside and Downside"],
    [/\b(?:Low|High) case\b|\b(?:low|high) case\b/, "the scenarios are called Upside and Downside, never low or high case"],
    [/Assumption Owner|Regional Lead|Country Lead|Forecasting CoE/, "use the workbook role names"],
  ];
  for (const f of files) {
    const text = readFileSync(f, "utf8");
    for (const [re, why] of banned) {
      const hit = text.match(re);
      ok(!hit, `${f.replace(process.cwd(), "")}: "${hit?.[0]}" must not appear: ${why}`);
    }
  }
});

console.log(`\ngovernance tests: ${pass} passed, ${fail} failed`);
failures.forEach((f) => console.log("  FAIL " + f));
process.exit(fail ? 1 : 0);
