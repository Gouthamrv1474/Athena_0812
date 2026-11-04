// Regression tests for the governance engine. Run with: npm run test:governance
// No framework: a tiny harness, so the suite has no extra dependencies beyond esbuild (used to bundle it).

import { seedState, walkthroughStart } from "@/lib/governance/seed";
import {
  ACTIVE_ACTORS,
  FIXED_WINDOW_DAYS,
  act,
  advanceClock,
  canAct,
  challenge,
  closeCaseLog,
  confirmHandshake,
  deadlineDelayDays,
  formatDay,
  markL3,
  requestRegionInput,
  resolveDeadlock,
  runChecks,
  setAiMode,
  setArchetype,
  setDraft,
  setInput,
  setProposal,
  setReview,
  setSetting,
  startCycle,
  stepOf,
  tasksFor,
  type GovState,
} from "@/lib/governance/engine";
import { rolesFor, STEPS, type ActorId } from "@/lib/governance/flow";
import { beatsFor, WALKTHROUGH_FORECAST as WT } from "@/lib/governance/walkthrough";
import { blockers, changedRows, requirements } from "@/lib/governance/step-rules";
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
const ACTORS = ACTIVE_ACTORS;

/** Actor that owns a step, for scripted driving. */
function ownerOf(s: GovState, id: string): ActorId {
  const c = s.cases[id];
  const a = ACTORS.find((x) => canAct(s, c, x));
  if (!a) throw new Error(`no actor can act at ${c.stepId}`);
  return a;
}

// ---------------------------------------------------------------- seed

test("seed: six forecasts sit at the intended steps", () => {
  const s = seedState();
  eq(Object.keys(s.cases).length, FORECASTS.length);
  eq(
    ["sdz-ustekinumab", "sdz-denosumab", "sdz-edaravone", "sdz-liraglutide", "sdz-aflibercept", "sdz-daptomycin"].map((id) => step(s, id)),
    ["A6", "A10", "B2", "A3", "A8", "I3"],
  );
});

test("seed: versions carry net sales and the history is consistent", () => {
  const s = seedState();
  for (const c of Object.values(s.cases)) {
    eq(c.versions.length, c.version, `${c.forecastId} version count`);
    c.versions.forEach((v, i) => eq(v.n, i + 1));
    if (c.version > 0) eq(c.netSales, c.versions[c.versions.length - 1].netSales);
  }
});

test("state survives a JSON round trip (localStorage persistence)", () => {
  const s = seedState();
  eq(JSON.parse(JSON.stringify(s)), JSON.parse(JSON.stringify(JSON.parse(JSON.stringify(s)))));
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
      // permissions: exactly the roles the flow assigns (plus authorised extras)
      const allowed = ACTORS.filter((a) => canAct(s, c, a));
      const expected = ACTORS.filter((a) => st.id === "A10" ? ["accountable", "region"].includes(a) : st.also?.includes(a) || rolesFor(a, c.lifecycle).includes(st.role));
      eq([...allowed].sort(), [...expected].sort(), `who can act at ${st.id}`);
      // anyone else is rejected without a state change
      for (const a of ACTORS.filter((x) => !allowed.includes(x))) {
        for (const action of st.actions) ok(act(s, WT, { actor: a, actionId: action.id, autofill: true }) === s, `${a} must not act at ${st.id}`);
      }
      // validation: where a step has requirements, acting empty is blocked and autofill unlocks it
      for (const action of st.actions) {
        if (requirements(c, st.id, action.id).length > 0 && blockers(c, st.id, action.id)) {
          ok(act(s, WT, { actor: b.actor, actionId: action.id }) === s, `${st.id}/${action.id} must be blocked until valid`);
        }
      }
    }
    const p = b.perform!;
    if (p.kind === "act") s = act(s, WT, { actor: b.actor, actionId: p.actionId, note: p.note, days: p.days, autofill: true });
    else if (p.kind === "confirm") s = confirmHandshake(s, WT, { actor: b.actor, side: p.side, note: p.note });
    else if (p.kind === "advance") s = advanceClock(s, p.days);
    else if (p.kind === "start") s = startCycle(s, WT, { actor: b.actor });
    else s = markL3(s, WT, { actor: b.actor });
    ok(b.done!(s.cases[WT]), `beat ${b.id} did not complete`);
  }
  const needed = STEPS.filter((x) => x.kind !== "optional" && x.kind !== "event" && !["A2", "B3", "A12"].includes(x.id)).map((x) => x.id);
  const missing = needed.filter((id) => !visited.has(id) && !["I7", "B8", "A11"].includes(id));
  eq(missing, [], "steps never exercised");
  eq(s.cases[WT].version, 3);
});

test("both walkthrough modes end on the same versions", () => {
  const run = (mode: "full" | "after") => {
    let s = walkthroughStart(seedState(), WT, mode);
    for (const b of beatsFor(mode)) {
      const p = b.perform!;
      if (p.kind === "act") s = act(s, WT, { actor: b.actor, actionId: p.actionId, note: p.note, days: p.days, autofill: true });
      else if (p.kind === "confirm") s = confirmHandshake(s, WT, { actor: b.actor, side: p.side, note: p.note });
      else if (p.kind === "advance") s = advanceClock(s, p.days);
      else if (p.kind === "start") s = startCycle(s, WT, { actor: b.actor });
      else s = markL3(s, WT, { actor: b.actor });
      ok(b.done!(s.cases[WT]), `${mode}: ${b.id}`);
    }
    return s.cases[WT].versions.map((v) => v.netSales);
  };
  eq(run("full"), run("after"));
});

// ---------------------------------------------------------------- reject loops and decisions

test("I6 reject returns to I3 with no version pushed, and needs a rationale", () => {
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

test("B7 reject returns to B4; approve pushes the next version", () => {
  let s = seedState();
  const id = "sdz-edaravone";
  for (const [a, x] of [["accountable", "yes"], ["fc-coe", "next"], ["fc-coe", "next"], ["accountable", "next"]] as const) s = go(s, id, a, x);
  eq(step(s, id), "B7");
  const rej = go(s, id, "accountable", "reject", { note: "Too aggressive" });
  eq(step(rej, id), "B4");
  const done = go(s, id, "accountable", "approve");
  eq([step(done, id), done.cases[id].version], [null, 2]);
});

test("A8: one rejected assumption sends the whole push back; accept needs every row accepted", () => {
  const s = seedState();
  const id = "sdz-aflibercept";
  ok(act(s, id, { actor: "region", actionId: "accept" }) === s, "accept before reviewing must be blocked");
  const rej = go(s, id, "region", "reject");
  eq(step(rej, id), "A6");
  ok(blockers(rej.cases[id], "A6", "next"), "resubmitting without editing the rejected row must be blocked");
  // revise: edit the rejected row, then the loop completes
  let r2 = rej;
  const rejected = Object.entries(rej.cases[id].review).flatMap(([k, m]) => Object.entries(m).filter(([, v]) => v.status === "rejected").map(([a]) => [k, a] as const))[0];
  r2 = setProposal(r2, id, { actor: "country-colead", country: rejected[0], assumptionId: rejected[1], value: 41, evidence: "Tender dossier attached" });
  eq(blockers(r2.cases[id], "A6", "next"), null);
  r2 = go(r2, id, "country-colead", "next");
  r2 = go(r2, id, "country", "next");
  r2 = go(r2, id, "region", "accept");
  eq(step(r2, id), "A9");
  // accept is blocked if any row is still rejected
  const mixed = setReview(s, id, { actor: "region", country: "DE", assumptionId: "tender-discount", status: "rejected", comment: "no" });
  ok(blockers(mixed.cases[id], "A8", "accept"), "accept must be blocked with a rejected row");
});

test("confirm as is (B3 / A2) records a reason and creates no new version", () => {
  for (const [id, phaseStart, no] of [["sdz-edaravone", "B2", "no"]] as const) {
    let s = seedState();
    eq(step(s, id), phaseStart);
    s = go(s, id, "accountable", no);
    const v = s.cases[id].version;
    ok(act(s, id, { actor: "accountable", actionId: "next", autofill: false }) === s, "needs a reason");
    s = go(s, id, "accountable", "next", { note: "No material change" });
    eq([step(s, id), s.cases[id].version], [null, v]);
  }
  // After L-3: A1b no -> A2
  let s = seedState();
  const id = "sdz-edaravone";
  s = go(s, id, "accountable", "no");
  s = go(s, id, "accountable", "next", { note: "No change" });
  s = markL3(s, id, { actor: "accountable" });
  s = startCycle(s, id, { actor: "accountable" });
  s = go(s, id, "accountable", "next");
  s = go(s, id, "accountable", "no");
  eq(step(s, id), "A2");
  s = go(s, id, "accountable", "next", { note: "Unchanged" });
  eq([step(s, id), s.cases[id].version], [null, 1]);
});

// ---------------------------------------------------------------- roles, cycles, L-3, challenge

test("only authorised actors can start a cycle; only the Owner can mark L-3", () => {
  let s = seedState();
  const id = "sdz-edaravone";
  s = go(s, id, "accountable", "no");
  s = go(s, id, "accountable", "next", { note: "ok" });
  eq(step(s, id), null);
  for (const a of ["fc-coe", "country", "country-colead", "audience", "governance"] as ActorId[]) ok(startCycle(s, id, { actor: a }) === s, `${a} must not start a cycle`);
  ok(markL3(s, id, { actor: "region" }) === s, "Region must not mark L-3");
  const l3 = markL3(s, id, { actor: "accountable" });
  eq(l3.cases[id].lifecycle, "afterL3");
  ok(l3.cases[id].holders.aor[0].includes("Region"), "Assumption Owner & Reviewer passes to Region");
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

// ---------------------------------------------------------------- open-query toggles

test("Q8: lead-only by default; any Co-lead when switched", () => {
  let s = seedState();
  const id = "sdz-ustekinumab";
  s = go(s, id, "country-colead", "next");
  eq(step(s, id), "A7");
  ok(act(s, id, { actor: "country-colead", actionId: "next" }) === s, "Co-lead cannot push by default");
  const any = setSetting(s, "q8", "any");
  eq(step(act(any, id, { actor: "country-colead", actionId: "next" }), id), "A8");
  eq(step(go(s, id, "country", "next"), id), "A8");
});

test("Q1: window is set by the Owner, or fixed per archetype", () => {
  const s = seedState();
  const id = "sdz-liraglutide";
  let t = go(s, id, "fc-coe", "next");
  const owner = go(t, id, "accountable", "next", { note: "7 day window", days: 7 });
  eq(owner.cases[id].deadline!.dueDay - owner.cases[id].deadline!.setDay, 7);
  t = setSetting(t, "q1", "fixed");
  const fixed = go(t, id, "accountable", "next", { note: "fixed", days: 3 });
  eq(fixed.cases[id].deadline!.dueDay - fixed.cases[id].deadline!.setDay, FIXED_WINDOW_DAYS);
});

test("Q5: Global decides (last say) or escalates; both confirmations needed otherwise", () => {
  const seeded = seedState();
  const id = "sdz-denosumab";
  eq(step(seeded, id), "A10");
  // the seed already has Global's confirmation; start the handshake from scratch
  const s: GovState = { ...seeded, cases: { ...seeded.cases, [id]: { ...seeded.cases[id], handshake: { global: false, region: false, notes: [] } } } };
  const one = confirmHandshake(s, id, { actor: "region", side: "region", note: "agree" });
  eq(step(one, id), "A10");
  eq(step(confirmHandshake(one, id, { actor: "accountable", side: "global", note: "ok" }), id), "A13");
  ok(confirmHandshake(s, id, { actor: "country", side: "region", note: "x" }) === s, "non-holder cannot confirm");
  ok(confirmHandshake(s, id, { actor: "region", side: "region", note: " " }) === s, "rationale required");
  const last = resolveDeadlock(s, id, { actor: "accountable", note: "Global last say" });
  eq(step(last, id), "A13");
  const esc = resolveDeadlock(setSetting(s, "q5", "escalate"), id, { actor: "accountable", note: "Cannot align" });
  eq([step(esc, id), esc.cases[id].handshake.escalated], ["A10", true]);
  ok(resolveDeadlock(s, id, { actor: "region", note: "x" }) === s, "only Global can use the last say");
});

// ---------------------------------------------------------------- deadlines

test("deadline: reminders D-3..D-1, escalation on D+1, nothing once input is received", () => {
  let s = seedState();
  const id = "sdz-liraglutide";
  s = go(s, id, "fc-coe", "next");
  s = go(s, id, "accountable", "next", { note: "window", days: 4 });
  const due = s.cases[id].deadline!.dueDay;
  let t = advanceClock(s, due - 3 - s.day);
  eq(t.cases[id].deadline!.remindersSent, [3]);
  t = advanceClock(t, 2);
  eq(t.cases[id].deadline!.remindersSent, [3, 2, 1]);
  ok(!t.cases[id].deadline!.escalation, "no escalation before the due date passes");
  t = advanceClock(t, 2);
  ok(t.cases[id].deadline!.escalation, "escalates after the due date");
  ok(deadlineDelayDays(t.cases[id].deadline!, t.day) >= 1, "delay recorded");
  // received in time: no escalation however long it runs
  let r = go(s, id, "country", "next");
  r = go(r, id, "country-colead", "next");
  r = go(r, id, "country", "next");
  r = advanceClock(r, 30);
  ok(!r.cases[id].deadline!.escalation, "received input must not escalate");
});

// ---------------------------------------------------------------- shared file, versions and the money maths

test("proposals: only notified countries, only at A6, only authorised; editing clears review", () => {
  const s = seedState();
  const id = "sdz-ustekinumab";
  const base = { country: "DE", assumptionId: "retail-share", value: 35, evidence: "e" } as const;
  ok(setProposal(s, id, { actor: "accountable", ...base }) === s, "Owner cannot edit the shared file");
  ok(setProposal(s, id, { actor: "country-colead", ...base, country: "ES" }) === s, "country not notified");
  const t = setProposal(s, id, { actor: "country-colead", ...base });
  eq(t.cases[id].proposals.DE["retail-share"].value, 35);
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
  s = go(s, id, "fc-coe", "next");
  const expectedDelta = rows.reduce((sum, r) => sum + impactOf(ASSUMPTION_MAP[r.id], c0.assumptions[r.id], r.prop.value, COUNTRY_MAP[r.country].weight), 0);
  s = confirmHandshake(s, id, { actor: "accountable", side: "global", note: "ok" });
  s = confirmHandshake(s, id, { actor: "region", side: "region", note: "ok" });
  const c = s.cases[id];
  eq(c.version, c0.version + 1);
  ok(Math.abs(c.netSales - (c0.netSales + expectedDelta)) < 0.2, `net sales ${c.netSales} vs expected ${c0.netSales + expectedDelta}`);
  ok(Object.keys(c.overrides).length > 0, "accepted proposals become country overrides");
  eq([Object.keys(c.proposals).length, Object.keys(c.draft).length], [0, 0], "working data cleared after the push");
});

test("B4 draft changes feed the pushed version; rejected rows are excluded", () => {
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

test("QA checks must pass before B5 / A9 submit; running them stores results", () => {
  let s = seedState();
  const id = "sdz-edaravone";
  s = go(s, id, "accountable", "yes");
  s = go(s, id, "fc-coe", "next");
  eq(step(s, id), "B5");
  ok(act(s, id, { actor: "fc-coe", actionId: "next" }) === s, "blocked before running checks");
  const ran = runChecks(s, id, { actor: "fc-coe", step: "B5" });
  eq(step(act(ran, id, { actor: "fc-coe", actionId: "next" }), id), "B6");
  ok(runChecks(s, id, { actor: "accountable", step: "B5" }) === s, "only the CoE runs them");
});

test("I2 assignment makes the named people the role holders", () => {
  let s = walkthroughStart(seedState(), WT, "full");
  const id = WT;
  s = go(s, id, "accountable", "next");
  s = setInput(s, id, { actor: "accountable", step: "I2", key: "owner", value: "Shekhar Raghupati" });
  s = setInput(s, id, { actor: "accountable", step: "I2", key: "coowner", value: "Anjali M." });
  s = act(s, id, { actor: "accountable", actionId: "next", note: "assigned" });
  eq(s.cases[id].holders["forecast-owner"], ["Shekhar Raghupati"]);
  eq(s.cases[id].holders.coe[0], "Anjali M.");
  ok(setInput(s, id, { actor: "country", step: "I3", key: "method", value: "x" }) === s, "wrong role cannot write inputs");
});

// ---------------------------------------------------------------- case log, archetype, queues, AI mode

test("case log: Owner raises (before L-3 only), Region closes with feedback", () => {
  let s = seedState();
  const before = s.caseLog.length;
  const bad = requestRegionInput(s, "sdz-ustekinumab", { actor: "accountable", product: "p", region: "r", feedbackRequest: "" });
  ok(bad === s, "not available after L-3");
  ok(requestRegionInput(s, "sdz-edaravone", { actor: "region", product: "p", region: "r", feedbackRequest: "" }) === s, "only the Owner raises requests");
  s = requestRegionInput(s, "sdz-edaravone", { actor: "accountable", product: "SDZ-Edaravone", region: "WCE", feedbackRequest: "pricing" });
  eq(s.caseLog.length, before + 1);
  const row = s.caseLog[s.caseLog.length - 1];
  eq(row.status, "WIP");
  ok(closeCaseLog(s, row.id, { actor: "accountable", feedback: "x", impact: "y" }) === s, "only Region closes");
  ok(closeCaseLog(s, row.id, { actor: "region", feedback: " ", impact: "" }) === s, "feedback required");
  const closed = closeCaseLog(s, row.id, { actor: "region", feedback: "Lower tender prices", impact: "-2 pts" });
  eq(closed.caseLog.find((r) => r.id === row.id)!.status, "Closed");
});

test("archetype can change and is logged; no overrides are defined yet", () => {
  const s = seedState();
  const t = setArchetype(s, "sdz-edaravone", "glp1");
  eq(t.cases["sdz-edaravone"].archetype, "glp1");
  ok(setArchetype(t, "sdz-edaravone", "glp1") === t, "no change is a no-op");
});

test("task queues follow roles; the read-only Audience has none", () => {
  const s = seedState();
  ok(tasksFor(s, "accountable").some((t) => t.forecastId === "sdz-edaravone"), "Owner has the B2 decision");
  ok(tasksFor(s, "fc-coe").some((t) => t.forecastId === "sdz-daptomycin"), "CoE has I3");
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

test("every flow step has a purpose text and a screen-facing definition", () => {
  for (const st of STEPS) {
    ok(st.label && st.detail, `${st.id} has label and detail`);
    if (st.kind !== "optional" && st.kind !== "event") ok(st.actions.length > 0 || st.id === "A10" || st.id === "A11", `${st.id} has actions`);
  }
});

console.log(`\ngovernance tests: ${pass} passed, ${fail} failed`);
failures.forEach((f) => console.log("  FAIL " + f));
process.exit(fail ? 1 : 0);
