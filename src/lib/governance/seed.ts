// Demo seed: each of the six sample forecasts is built by replaying real engine actions up to a target
// step, so the audit trail, versions and role holders are all consistent with the flow rules.

import { FORECASTS } from "@/lib/forecast-data";
import type { ArchetypeId } from "./archetypes";
import {
  act,
  advanceClock,
  confirmHandshake,
  initialState,
  markL3,
  newCase,
  startCycle,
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
const AFTER_L3_TO_A3: Op[] = ["L3", "START", op("next"), op("yes")];
const A3_TO_A6: Op[] = [op("next"), op("next", "Please submit local assumptions within the window", 9), op("next")];
const A6_TO_A8: Op[] = [op("next"), op("next")];

const SCRIPTS: Record<string, Op[]> = {
  "sdz-ustekinumab": [...INITIAL, ...BEFORE_L3, ...AFTER_L3_TO_A3, ...A3_TO_A6], // waiting on Co-leads (A6), deadline in 3 days
  "sdz-aflibercept": [...INITIAL, ...BEFORE_L3, ...AFTER_L3_TO_A3, ...A3_TO_A6, ...A6_TO_A8], // Region review (A8)
  "sdz-denosumab": [...INITIAL, ...BEFORE_L3, ...AFTER_L3_TO_A3, ...A3_TO_A6, ...A6_TO_A8, op("accept"), op("next"), "HS:global"], // handshake, Global done
  "sdz-liraglutide": [...INITIAL, ...AFTER_L3_TO_A3], // CoE central baseline (A3)
  "sdz-edaravone": [...INITIAL, "START", op("next")], // Owner decides Update? (B2)
  "sdz-daptomycin": [op("next"), op("next", "Nalina Sen (Owner) · Anjali M. (Co-owner)")], // CoE assess gaps (I3)
};

const ARCHETYPE_BY_ID: Record<string, ArchetypeId> = {
  "sdz-ustekinumab": "bio",
  "sdz-denosumab": "bio",
  "sdz-aflibercept": "bio",
  "sdz-liraglutide": "glp1",
  "sdz-edaravone": "inhouse-gx",
  "sdz-daptomycin": "cross-regional-bd",
};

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
      state = act(state, id, { actor: actorForRole(step.role), actionId: o.a, note: o.note, days: o.days, day, autofill: true });
    }
  });
  return state;
}

export function seedState(): GovState {
  let state = initialState();
  FORECASTS.forEach((f) => {
    state.cases[f.id] = newCase(f.id, ARCHETYPE_BY_ID[f.id] ?? "bio", f.netSales2031);
  });
  for (const f of FORECASTS) state = runScript(state, f.id, SCRIPTS[f.id] ?? [], 0);

  // Region input requests (the SME "Before L-3 case log"): one in flight, one closed.
  state.caseLog = [
    { id: "CL-001", forecastId: "sdz-edaravone", archetype: "inhouse-gx", product: "SDZ-Edaravone", region: "Western & Central Europe", dateShared: -6, initiatedBy: "Nalina Sen", feedback: "", impact: "", status: "WIP" },
    { id: "CL-002", forecastId: "sdz-ustekinumab", archetype: "bio", product: "SDZ-Ustekinumab", region: "Western & Central Europe", dateShared: -40, initiatedBy: "Nalina Sen", feedback: "Regional tender pricing is likely to settle below the global assumption", impact: "Penetration curve shifted ~2 pts lower in EU5", status: "Closed" },
  ];

  state.day = 0;
  return advanceClock(state, 0);
}

/** Puts one forecast at the start of an After L-3 update cycle (A1) so the guided walkthrough always starts clean. */
export function walkthroughStart(input: GovState, id: string, mode: "full" | "after" = "after"): GovState {
  const today = input.day;
  let state = { ...input, cases: { ...input.cases, [id]: newCase(id, ARCHETYPE_BY_ID[id] ?? "bio", FORECASTS.find((f) => f.id === id)?.netSales2031 ?? 0) } };
  // "full" starts from a blank forecast; "after" replays Initial and Before L-3 as history.
  if (mode === "full") return state;
  state = runScript(state, id, [...INITIAL, ...BEFORE_L3, "L3", "START"], today - 3);
  return { ...state, day: today };
}
