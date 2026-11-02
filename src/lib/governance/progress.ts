import type { GovCase } from "./engine";
import { STEP_MAP } from "./flow";

/** Steps that appear in progress bars: the main path, not the optional Region lane or the L-3 handover event. */
export const HIDDEN_FROM_PROGRESS = new Set(["I8", "B10", "A0", "A11"]);

/** Steps completed in the case's current cycle. */
export function doneSteps(c: GovCase) {
  const ids = new Set(
    c.audit
      .filter((a) => a.cycle === c.cycle && a.phase === c.phase && (a.kind === "step" || a.kind === "version") && a.stepId)
      .map((a) => a.stepId as string),
  );
  if (c.handshake.global && c.handshake.region) ids.add("A10");
  return ids;
}

/** Who holds a step right now, as a short display string. */
export function holderOf(c: GovCase, stepId: string) {
  const step = STEP_MAP[stepId];
  const h = c.holders[step.role];
  return h.length ? h[0] : "—";
}
