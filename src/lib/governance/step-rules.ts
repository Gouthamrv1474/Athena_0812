// What each step needs before it can move on (blockers), what "Fill with demo data" puts in, and how the
// QA checks are evaluated. Used by the engine (so rules hold however a step is completed) and by the screens
// (so buttons explain why they are disabled).

import type { GovCase } from "./engine";
import {
  ASSUMPTION_MAP,
  COUNTRIES,
  DEMO_PROPOSALS,
  GAP_ITEMS,
  PEOPLE,
  QA_CHECKS,
  SCENARIOS,
  round1,
  type Proposal,
} from "./assumptions";

export type CheckResult = { pass: boolean; detail: string };

export function inp<T>(c: GovCase, step: string, key: string, fallback: T): T {
  const v = c.inputs[step]?.[key];
  return (v === undefined ? fallback : v) as T;
}

export type ChangedRow = { country: string; id: string; prop: Proposal };

/** Country proposals that actually differ from the current baseline. */
export function changedRows(c: GovCase, onlyCountry?: string): ChangedRow[] {
  const rows: ChangedRow[] = [];
  for (const [country, map] of Object.entries(c.proposals)) {
    if (onlyCountry && country !== onlyCountry) continue;
    for (const [id, prop] of Object.entries(map)) {
      if (prop.value !== c.assumptions[id]) rows.push({ country, id, prop });
    }
  }
  return rows;
}

export function evaluateChecks(c: GovCase, kind: "model" | "consolidation"): Record<string, CheckResult> {
  const out: Record<string, CheckResult> = {};
  if (kind === "model") {
    const delay = c.draft["launch-delay"]?.value ?? c.assumptions["launch-delay"];
    for (const chk of QA_CHECKS.model) {
      if (chk.id === "launch") out[chk.id] = delay <= 6 ? { pass: true, detail: "Launch slip within 6 months" } : { pass: false, detail: "Launch slip above 6 months needs Owner sign-off" };
      else out[chk.id] = { pass: true, detail: "Reconciled" };
    }
    return out;
  }
  const rows = changedRows(c);
  const missing = rows.filter((r) => !r.prop.evidence.trim());
  const implausible = rows.filter((r) => Math.abs(r.prop.value - c.assumptions[r.id]) > ASSUMPTION_MAP[r.id].maxDelta);
  out.evidence = missing.length === 0 ? { pass: true, detail: `${rows.length} changes, all evidenced` } : { pass: false, detail: `${missing.length} change(s) without evidence` };
  out.range = implausible.length === 0 ? { pass: true, detail: "All changes within the plausible range" } : { pass: false, detail: `${implausible.length} change(s) outside the plausible range` };
  out.rollup = { pass: true, detail: `${c.countries.length} countries consolidated` };
  out.units = { pass: true, detail: "Units and currency aligned" };
  out.baseline = { pass: true, detail: `Based on V${c.version}` };
  return out;
}

const allPass = (r: Record<string, CheckResult> | undefined, ids: string[]) => !!r && ids.every((id) => r[id]?.pass);

/** Rationale for sending a Region review back, built from the comments left on rejected assumptions. */
export function composeRejectNote(c: GovCase): string {
  return Object.values(c.review)
    .flatMap((m) => Object.entries(m))
    .filter(([, r]) => r.status === "rejected" && r.comment)
    .map(([id, r]) => `${ASSUMPTION_MAP[id].label}: ${r.comment}`)
    .join("; ");
}

export type Req = { label: string; ok: boolean; hint: string };

/** The conditions an action needs, each with a plain-language hint. Drives both the checklist and the disabled state. */
export function requirements(c: GovCase, stepId: string, actionId: string): Req[] {
  const g = <T,>(key: string, fallback: T) => inp<T>(c, stepId, key, fallback);
  const r = (label: string, ok: boolean, hint = label): Req => ({ label, ok, hint });
  const noteOk = !!String(g("note", "")).trim();
  switch (stepId) {
    case "I1":
      return [
        r("CCO Platform and Product Source chosen", !!g("platform", "") && !!g("source", ""), "The CCO Platform or Product Source is missing. Choose both."),
        r("Business rationale entered", !!String(g("rationale", "")).trim(), "The business rationale is empty. Say why this forecast is needed."),
        r("At least one geography in scope", g<string[]>("scope", []).length > 0, "No geography is in scope yet. Select at least one."),
      ];
    case "I2":
      return [r("Forecast Owner chosen", !!g("owner", ""), "No Forecast Owner is chosen. Choose one."), r("Co-owner chosen", !!g("coowner", ""), "No Co-owner is chosen. Choose a primary Co-owner.")];
    case "I3":
      return [r("Method selected", !!g("method", ""), "No forecasting method is selected. Select one."), r("Every data item has a status", GAP_ITEMS.every((x) => !!g(`gap_${x.id}`, "")), "Some data items have no status. Set a status for each one.")];
    case "I4":
      return [r("Forecast generated", !!g("generated", false), "The forecast has not been generated. Generate it first."), r("All technical QA ticked", QA_CHECKS.model.every((x) => !!g(`qa_${x.id}`, false)), "Some technical QA checks are not ticked. Tick each one once it is done.")];
    case "I5":
    case "B6":
      return [r("Exactly three scenarios selected", g<string[]>("scenarios", []).length === 3, "The number of scenarios is not three. Pick exactly three.")];
    case "I6":
    case "B7":
      if (actionId === "reject") return [r("Rationale for rejecting entered", noteOk, "A rejection needs a reason. Add a rationale.")];
      return c.ai === "degraded" ? [r("Degraded-mode acknowledgement ticked", !!g("ackDegraded", false), "AI services were degraded while this version was prepared. Tick the acknowledgement to continue.")] : [];
    case "B1":
    case "A1":
      return [r("Trigger chosen", !!g("trigger", ""), "No trigger is chosen. Choose what prompted the update."), r("What changed described", !!String(g("detail", "")).trim(), "What changed is not described. Describe it in a few words.")];
    case "B2":
    case "A2":
      return [r("Justification recorded", !!String(g("justification", "")).trim(), "The justification is empty. Record why you decided this.")];
    case "B3":
    case "A3":
      return [r("Reason for no update entered", noteOk, "No reason is given. Enter why no update is needed.")];
    case "B4":
      return [r("At least one assumption changed", Object.keys(c.draft).length > 0, "No assumption has changed. Change at least one."), r("Every change has a reason", Object.values(c.draft).every((d) => d.note.trim()), "Some changes have no reason. Give a reason for each change.")];
    case "B5":
      return [r("QA checks run and all passed", allPass(g<Record<string, CheckResult> | undefined>("results", undefined), QA_CHECKS.model.map((x) => x.id)), "The QA checks have not all passed. Run them, and fix any that fail.")];
    case "A5":
      return [r("Impact assessment recorded", !!String(g("assessment", "")).trim(), "The impact assessment is empty. Say what the update means for your markets.")];
    case "A6":
      return [r("Reason recorded", !!String(g("reason", "")).trim(), "The reason is empty. Record why Country input is or is not needed.")];
    case "A7": {
      const days = Number(g("days", c.deadline?.requestedDays ?? 0));
      return [
        r("SMEs consulted recorded", g<string[]>("smes", []).length > 0, "No SMEs are recorded. Record who you consulted."),
        r("SME input noted", !!String(g("smeNotes", "")).trim(), "The SME input is empty. Note what they said."),
        r("Proposed due date set", days >= 1, "No response date is proposed. Enter a number of days."),
      ];
    }
    case "A8": {
      const rows = changedRows(c);
      const rejected = Object.values(c.review).some((m) => Object.values(m).some((x) => x.status === "rejected"));
      return [
        r("At least one assumption changed", rows.length > 0, "No assumption has changed. Change at least one."),
        r("Every change has evidence", rows.every((x) => x.prop.evidence.trim()), "Some changes have no evidence. Add a source or attach a document for each."),
        r("Rejected assumptions revised", !rejected, "Region rejected some assumptions and they are unchanged. Revise them before resubmitting."),
      ];
    }
    case "A9": {
      const rows = changedRows(c);
      const decided = rows.filter((x) => c.review[x.country]?.[x.id]);
      const rejected = rows.filter((x) => c.review[x.country]?.[x.id]?.status === "rejected");
      if (actionId === "accept") return [r("Every assumption reviewed", rows.length > 0 && decided.length === rows.length, "Some assumptions are not reviewed yet. Mark each one accepted or rejected."), r("None rejected", rejected.length === 0, "Some assumptions are rejected, so the submission cannot be accepted. Send it back for revision instead.")];
      return [r("At least one assumption rejected", rejected.length > 0, "No assumption is rejected. Reject at least one, with a comment, or accept the submission."), r("Rationale available", noteOk || rejected.some((x) => c.review[x.country]?.[x.id]?.comment), "A rejection needs a reason. Add a rationale or a comment on a rejected assumption.")];
    }
    case "A10":
      return [r("QA checks run and all passed", allPass(g<Record<string, CheckResult> | undefined>("results", undefined), QA_CHECKS.consolidation.map((x) => x.id)), "The QA checks have not all passed. Run them, and fix any that fail.")];
    case "A13":
      return [r("At least one recipient selected", g<string[]>("notify", []).length > 0, "No recipient is selected. Select who to notify.")];
    default:
      return [];
  }
}

/** First reason a step action cannot be taken yet, or null. */
export function blockers(c: GovCase, stepId: string, actionId: string): string | null {
  return requirements(c, stepId, actionId).find((x) => !x.ok)?.hint ?? null;
}

/** Fills the current step with realistic sample data (also used by the walkthrough's "Do it for me"). */
export function autofill(c: GovCase, stepId: string, actionId?: string) {
  const set = (key: string, value: unknown) => {
    c.inputs[stepId] = { ...(c.inputs[stepId] ?? {}), [key]: value };
  };
  const setAll = (vals: Record<string, unknown>) => Object.entries(vals).forEach(([k, v]) => set(k, v));

  switch (stepId) {
    case "I1":
      setAll({ launch: "Mar 2027", platform: inp<string>(c, "I1", "platform", c.platform), source: inp<string>(c, "I1", "source", c.source), scope: ["Germany", "France", "Italy"], rationale: "Strategic biosimilar launch; the originator loses exclusivity in 2027 and the EU5 opportunity justifies a global forecast.", requester: "CCO Platform team" });
      break;
    case "I2":
      setAll({ owner: PEOPLE.owners[0], coowner: PEOPLE.coe[0], backup: PEOPLE.coe[1], note: "Owner and Co-owner confirmed by the CCO" });
      break;
    case "I3":
      setAll({ method: "Analogue curve", notes: "Use the three closest biosimilar analogs; epidemiology gap closed from registry data.", gap_epi: "Available", gap_analogs: "Available", gap_price: "Available", gap_competitor: "Gap — SME needed", gap_launch: "Available" });
      break;
    case "I4":
      setAll({ generated: true, smes: true, ...Object.fromEntries(QA_CHECKS.model.map((x) => [`qa_${x.id}`, true])) });
      break;
    case "I6":
    case "B7":
      if (c.ai === "degraded" && actionId !== "reject") set("ackDegraded", true);
      break;
    case "I5":
    case "B6":
      // Filling the screen in for the Owner keeps a valid pick of three scenarios, including a promoted personal one.
      const already = inp<string[]>(c, stepId, "scenarios", []);
      setAll({ scenarios: already.length === 3 ? already : ["base", "upside", "downside"], fit: "Strong fit", comment: "Strategic fit confirmed; three scenarios selected for planning." });
      break;
    case "B1":
    case "A1":
      setAll({ trigger: "Launch timing change", detail: "Regulatory launch milestone moved by two months.", affected: ["launch-delay", "time-to-peak"], evidence: "Regulatory agency correspondence, 28 Oct 2026", urgency: "Normal" });
      break;
    case "B2":
    case "A2":
      setAll({ justification: actionId === "no" ? "Launch change is within the existing forecast tolerance." : "Launch slip and timing materially change uptake; an update is needed.", ...(actionId === "no" ? { note: "No material change to the forecast" } : {}) });
      break;
    case "B4":
      c.draft = { "launch-delay": { value: 2, note: "Regulatory milestone moved by two months" }, "market-growth": { value: 3.8, note: "Updated IQVIA volume trend" } };
      break;
    case "B5":
      setAll({ results: evaluateChecks(c, "model") });
      break;
    case "A5":
      setAll({ assessment: "The launch change moves uptake in two of our markets; tender timing is the main exposure." });
      break;
    case "A6":
      setAll({ reason: actionId === "no" ? "No market-specific change; the central baseline is sufficient." : "Tender timing differs by country, so Country input is needed." });
      break;
    case "A7":
      setAll({ smes: [PEOPLE.smes[0], PEOPLE.smes[1]], smeNotes: "Pricing SME: tender discounts are moving up. Market access SME: listing timelines are slipping.", days: 7 });
      break;
    case "A8": {
      for (const country of c.countries) {
        const demo = DEMO_PROPOSALS[country] ?? {};
        c.proposals[country] = { ...(c.proposals[country] ?? {}) };
        for (const [id, p] of Object.entries(demo)) {
          const existing = c.proposals[country][id];
          // Re-submissions only top up rows that are missing or were rejected.
          if (!existing || c.review[country]?.[id]?.status === "rejected") {
            c.proposals[country][id] = { ...p, evidence: existing ? `${p.evidence}; tender dossier attached` : p.evidence };
            if (c.review[country]) delete c.review[country][id];
          } else if (!existing.evidence) existing.evidence = p.evidence;
        }
      }
      break;
    }
    case "A9":
      for (const r of changedRows(c)) {
        c.review[r.country] = { ...(c.review[r.country] ?? {}) };
      }
      if (actionId === "reject") {
        const rows = changedRows(c);
        const first = rows.find((r) => r.id === "tender-discount") ?? rows[0];
        for (const r of rows) c.review[r.country][r.id] = r.country === first.country && r.id === first.id ? { status: "rejected", comment: "Tender discount change lacks evidence; please attach the tender dossier" } : { status: "accepted", comment: "" };
      } else {
        for (const r of changedRows(c)) c.review[r.country][r.id] = { status: "accepted", comment: c.review[r.country][r.id]?.comment ?? "" };
      }
      break;
    case "A10":
      setAll({ results: evaluateChecks(c, "consolidation") });
      break;
    case "A13":
      setAll({ notify: ["Regions", "Countries", "BD / PM"], summary: "The update is final and is now the Source of Truth." });
      break;
  }
}

export function projectedNetSales(c: GovCase): number {
  let delta = 0;
  for (const [id, d] of Object.entries(c.draft)) delta += (d.value - c.assumptions[id]) * ASSUMPTION_MAP[id].sensitivity;
  const weight = (code: string) => COUNTRIES.find((x) => x.code === code)?.weight ?? 0;
  for (const country of c.countries) {
    for (const [id, p] of Object.entries(c.proposals[country] ?? {})) {
      const r = c.review[country]?.[id];
      if (r && r.status !== "accepted") continue;
      delta += (p.value - c.assumptions[id]) * ASSUMPTION_MAP[id].sensitivity * weight(country);
    }
  }
  return round1(c.netSales + delta);
}

export function scenarioNetSales(base: number, scenarioId: string) {
  return round1(base * (SCENARIOS.find((s) => s.id === scenarioId)?.multiplier ?? 1));
}
