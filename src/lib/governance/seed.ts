// Demo seed: each of the six sample forecasts is built by replaying real engine actions up to a target
// step, so the audit trail, versions and role holders are all consistent with the flow rules.

import { FORECASTS } from "@/lib/forecast-data";
import type { PlatformId, SourceId } from "./project-profile";
import {
  act,
  advanceClock,
  confirmHandshake,
  decideScenario,
  initialState,
  markL3,
  newCase,
  saveScenario,
  startCycle,
  submitScenario,
  stepOf,
  type GovState,
} from "./engine";
import type { ActorId, RoleId } from "./flow";

type Op = { a: string; note?: string; days?: number } | "L3" | "START" | "HS:global";

const op = (a: string, note?: string, days?: number): Op => ({ a, note, days });

const INITIAL: Op[] = [
  op("next"), op("next", "Nalina Sen (Owner) · Shekhar R. (Co-owner)"), op("next"), op("next"), op("next"), op("approve"),
];
const BEFORE_L3: Op[] = ["START", op("next"), op("yes"), op("next"), op("next"), op("next"), op("approve")];
// After L-3: A1 request, A2 "Update?" yes, then the CoE baseline (A4). Countries are then notified automatically (A4a).
const AFTER_L3_TO_A4: Op[] = ["L3", "START", op("next"), op("yes")];
const A4_TO_A7: Op[] = [op("next"), op("next"), op("yes"), op("next")]; // baseline set; Region assesses (A5) and asks for Country input (A6); Country SME inputs recorded; now at A8
const A7_TO_A8: Op[] = [op("next")]; // the Editor Lead submits

const SCRIPTS: Record<string, Op[]> = {
  "sdz-ustekinumab": [...INITIAL, ...BEFORE_L3, ...AFTER_L3_TO_A4, ...A4_TO_A7], // Country team editing (A8), deadline in 4 days
  "sdz-aflibercept": [...INITIAL, ...BEFORE_L3, ...AFTER_L3_TO_A4, ...A4_TO_A7, ...A7_TO_A8], // Region review (A9)
  "sdz-denosumab": [...INITIAL, ...BEFORE_L3, ...AFTER_L3_TO_A4, ...A4_TO_A7, ...A7_TO_A8, op("accept"), op("next"), "HS:global"], // handshake, Global done
  "sdz-liraglutide": [...INITIAL, ...AFTER_L3_TO_A4], // CoE central baseline (A4)
  "sdz-edaravone": [...INITIAL, "START", op("next")], // Owner decides Update? (B2)
  "sdz-daptomycin": [op("next"), op("next", "Nalina Sen (Owner) · Anjali M. (Co-owner)")], // CoE assess gaps (I3)
};

const PROFILE_BY_ID: Record<string, { platform: PlatformId; source: SourceId }> = {
  "sdz-ustekinumab": { platform: "biosimilars", source: "in-house" },
  "sdz-denosumab": { platform: "biosimilars", source: "in-house" },
  "sdz-aflibercept": { platform: "biosimilars", source: "bd" },
  "sdz-liraglutide": { platform: "glp1", source: "in-house" },
  "sdz-edaravone": { platform: "generics-ai", source: "in-house" },
  "sdz-daptomycin": { platform: "generics-ai", source: "bd" },
};

const DEFAULT_PROFILE: { platform: PlatformId; source: SourceId } = { platform: "biosimilars", source: "in-house" };

function actorForRole(role: RoleId): ActorId {
  switch (role) {
    case "coe": return "fc-coe";
    case "aor": return "region";
    case "country-lead": return "country";
    case "country-coleads": return "country-colead";
    default: return "accountable";
  }
}

/** Replays a script of actions onto one case. Days are stamped backwards from `endDay` so history looks lived-in. */
function runScript(input: GovState, id: string, script: Op[], endDay: number): GovState {
  let state = input;
  script.forEach((o, i) => {
    const day = endDay - 3 * (script.length - 1 - i);
    const c = state.cases[id];
    if (o === "L3") state = markL3(state, id, { actor: "accountable", day });
    else if (o === "START") state = startCycle(state, id, { actor: "accountable", day });
    else if (o === "HS:global") state = confirmHandshake(state, id, { actor: "accountable", side: "global", note: "Consolidated view reviewed; assumptions look reasonable", day });
    else {
      const step = stepOf(c);
      if (!step) return;
      const actor: ActorId = step.id === "A8" ? "country" : actorForRole(step.role);
      state = act(state, id, { actor, actionId: o.a, note: o.note, days: o.days, day, autofill: true });
    }
  });
  return state;
}

export function seedState(): GovState {
  let state = initialState();
  FORECASTS.forEach((f) => {
    state.cases[f.id] = newCase(f.id, PROFILE_BY_ID[f.id] ?? DEFAULT_PROFILE, f.netSales2031);
  });
  for (const f of FORECASTS) state = runScript(state, f.id, SCRIPTS[f.id] ?? [], 0);

  // Region input requests (the SME "Before L-3 case log"): one in flight, one closed.
  state.caseLog = [
    { id: "CL-001", forecastId: "sdz-edaravone", platform: "generics-ai", source: "in-house", product: "SDZ-Edaravone", region: "Western & Central Europe", dateShared: -6, initiatedBy: "Nalina Sen", feedback: "", impact: "", status: "WIP" },
    { id: "CL-002", forecastId: "sdz-ustekinumab", platform: "biosimilars", source: "in-house", product: "SDZ-Ustekinumab", region: "Western & Central Europe", dateShared: -40, initiatedBy: "Nalina Sen", feedback: "Regional tender pricing is likely to settle below the global assumption", impact: "Penetration curve shifted ~2 pts lower in EU5", status: "Closed" },
  ];

  // Personal scenarios (5.12): the Forecast Owner has a private what-if, and the Country team has submitted one for review.
  state = saveScenario(state, "sdz-ustekinumab", { actor: "accountable", name: "Slower uptake and tender squeeze", changes: { "peak-share": 20, "tender-discount": 38 }, day: -5 });
  state = saveScenario(state, "sdz-ustekinumab", { actor: "country", name: "Germany: earlier peak share", changes: { "time-to-peak": 3 }, day: -4 });
  const submitted = state.cases["sdz-ustekinumab"].scenarios?.find((x) => x.owner === "country");
  if (submitted) state = submitScenario(state, "sdz-ustekinumab", { actor: "country", scenarioId: submitted.id, day: -3 });

  // More examples on other forecasts so every role that can build scenarios has something to look at, in each status.
  const addScenario = (forecastId: string, actor: ActorId, name: string, changes: Record<string, number>, day: number, then?: "submit" | { promote: string } | { ret: string }) => {
    state = saveScenario(state, forecastId, { actor, name, changes, day });
    const sc = state.cases[forecastId].scenarios?.at(-1);
    if (!sc || !then) return;
    state = submitScenario(state, forecastId, { actor, scenarioId: sc.id, day: day + 1 });
    if (typeof then === "object") {
      const owner: ActorId = state.cases[forecastId].regionOwned ? "region" : "accountable";
      state = decideScenario(state, forecastId, { actor: owner, scenarioId: sc.id, decision: "promote" in then ? "promote" : "return", note: "promote" in then ? then.promote : then.ret, day: day + 2 });
    }
  };
  addScenario("sdz-denosumab", "region", "Nordic tender squeeze", { "tender-discount": 39 }, -8);
  addScenario("sdz-denosumab", "country-colead", "Italy: slower uptake", { "peak-share": 19 }, -7, "submit");
  addScenario("sdz-denosumab", "stakeholders", "Supply risk: launch slips six months", { "launch-delay": 6 }, -9, { promote: "A realistic supply risk. Worth carrying into the next version's scenarios." });
  addScenario("sdz-edaravone", "fc-coe", "Market growth upside", { "market-growth": 5.2 }, -6);
  addScenario("sdz-aflibercept", "country", "France: faster peak share", { "time-to-peak": 3 }, -10, { ret: "Outside the range agreed for France. Add the supporting evidence and resubmit." });
  addScenario("sdz-daptomycin", "accountable", "Retail channel grows", { "retail-share": 35 }, -4);

  state.day = 0;
  return advanceClock(state, 0);
}

/** Puts one forecast at the start of an After L-3 update cycle (A1) so the guided walkthrough always starts clean. */
export function walkthroughStart(input: GovState, id: string, mode: "full" | "after" = "after"): GovState {
  const today = input.day;
  let state = { ...input, cases: { ...input.cases, [id]: newCase(id, PROFILE_BY_ID[id] ?? DEFAULT_PROFILE, FORECASTS.find((f) => f.id === id)?.netSales2031 ?? 0) } };
  // "full" starts from a blank forecast; "after" replays Initial and Before L-3 as history.
  if (mode === "full") return state;
  state = runScript(state, id, [...INITIAL, ...BEFORE_L3, "L3", "START"], today - 3);
  return { ...state, day: today };
}
