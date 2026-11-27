// The state and action matrix: for every step, who may act and what must be true before each action is enabled.
// Built from the engine and the step rules themselves, so it cannot drift from what the application enforces.

import { ACTIVE_ACTORS, canAct, initialState, newCase, type GovCase } from "./engine";
import { PHASE_ORDER, STEPS, ROLES, type ActorId, type PhaseId, type StepKind } from "./flow";
import { requirements } from "./step-rules";

export type MatrixAction = { id: string; label: string; to: string; tone?: "primary" | "reject" | "neutral"; needs: string[]; noteLabel?: string };
export type MatrixRow = { stepId: string; phase: PhaseId; label: string; kind: StepKind; role: string; who: ActorId[]; actions: MatrixAction[] };

function caseAt(phase: PhaseId, stepId: string): GovCase {
  const c = newCase("matrix", { platform: "biosimilars", source: "in-house" }, 0);
  c.lifecycle = phase;
  c.phase = phase;
  c.stepId = stepId;
  return c;
}

export function gatingMatrix(): MatrixRow[] {
  const state = initialState();
  return STEPS.map((s) => {
    const c = caseAt(s.phase, s.id);
    return {
      stepId: s.id,
      phase: s.phase,
      label: s.label,
      kind: s.kind,
      role: ROLES[s.role].label,
      who: ACTIVE_ACTORS.filter((a) => canAct(state, c, a)),
      actions: s.actions.map((a) => ({
        id: a.id,
        label: a.label,
        to: a.to,
        tone: a.tone,
        noteLabel: a.note?.required ? a.note.label : undefined,
        needs: requirements(c, s.id, a.id).map((r) => r.label),
      })),
    };
  });
}

export const MATRIX_PHASES = PHASE_ORDER;

/** Gates that are not tied to one step. Each is enforced by a `whyCannot...` function or a guard in `engine.ts`. */
export const GENERAL_GATES: { action: string; who: string; when: string }[] = [
  { action: "Raise a forecast update request (B1 or A1)", who: "Forecast Owner, authorised stakeholders, Region", when: "No cycle is running, and the forecast is past its Initial phase" },
  { action: "Mark L-3 reached (A0)", who: "Forecast Owner (Region on Region-owned projects)", when: "No cycle is running, and the forecast is Before L-3. It cannot be undone" },
  { action: "Raise a Global challenge", who: "Forecast Owner", when: "At any time, with a note. The challenge is logged and the case does not move" },
  { action: "Modify or negotiate the Country deadline", who: "Forecast Owner", when: "A deadline exists and the Country input has not been received" },
  { action: "Request Region or Country input (I8, B4a)", who: "Forecast Owner", when: "Before L-3 only, criteria based" },
  { action: "Submit at A8 (Country edits)", who: "Country Assumption Editor Lead; any Co-lead once the Country group model is in place (after M1)", when: "Every requirement of the step is met" },
  { action: "Global confirms at A11 in degraded AI mode", who: "Forecast Owner", when: "After ticking the acknowledgement that the version was prepared while AI services were degraded" },
];
