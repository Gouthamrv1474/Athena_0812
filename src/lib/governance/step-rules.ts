// What each step needs before it can move on (blockers), what "Fill with demo data" puts in, and how the
// QA checks are evaluated. Used by the engine (so rules hold however a step is completed) and by the screens
// (so buttons explain why they are disabled).

import type { GovCase } from "./engine";
import {
  ASSUMPTION_MAP,
  COUNTRIES,
  DEMO_PROPOSALS,
  GAP_ITEMS,
  OWN_COUNTRY,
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

/** First reason a step action cannot be taken yet, or null. */
export function blockers(c: GovCase, stepId: string, actionId: string): string | null {
  const g = <T,>(key: string, fallback: T) => inp<T>(c, stepId, key, fallback);
  switch (stepId) {
    case "I1":
      if (!String(g("rationale", "")).trim()) return "Add the business rationale for the request.";
      if (g<string[]>("scope", []).length === 0) return "Select at least one geography in scope.";
      return null;
    case "I2":
      if (!g("owner", "") || !g("coowner", "")) return "Choose an Owner and a Co-owner.";
      return null;
    case "I3":
      if (!g("method", "")) return "Select the forecasting method.";
      if (GAP_ITEMS.some((x) => !g(`gap_${x.id}`, ""))) return "Set a status for every data item.";
      return null;
    case "I4":
      if (!g("generated", false)) return "Generate the forecast first.";
      if (QA_CHECKS.model.some((x) => !g(`qa_${x.id}`, false))) return "Tick every technical QA check.";
      return null;
    case "I5":
    case "B6":
      if (g<string[]>("scenarios", []).length !== 3) return "Pick exactly three scenarios.";
      return null;
    case "B1":
    case "A1":
      if (!g("trigger", "")) return "Choose the trigger for the update.";
      if (!String(g("detail", "")).trim()) return "Describe what changed.";
      return null;
    case "B2":
    case "A1b":
      if (!String(g("justification", "")).trim()) return "Record the justification for the decision.";
      return null;
    case "B4":
      if (Object.keys(c.draft).length === 0) return "Make at least one assumption change.";
      return null;
    case "B5":
      return allPass(g<Record<string, CheckResult> | undefined>("results", undefined), QA_CHECKS.model.map((x) => x.id)) ? null : "Run the QA checks; all must pass.";
    case "A4":
      if (g<string[]>("countries", []).length === 0) return "Select at least one country to notify.";
      return null;
    case "A5": {
      const assign = g<Record<string, string[]>>("assign", {});
      if (c.countries.some((k) => (assign[k] ?? []).length === 0)) return "Assign at least one Co-lead for every country.";
      return null;
    }
    case "A6": {
      const own = changedRows(c, OWN_COUNTRY);
      if (own.length === 0) return "Change at least one assumption for your country.";
      if (own.some((r) => !r.prop.evidence.trim())) return "Every change needs evidence.";
      if (Object.values(c.review[OWN_COUNTRY] ?? {}).some((r) => r.status === "rejected")) return "Address the rejected assumptions (edit them) before resubmitting.";
      return null;
    }
    case "A7": {
      const rows = changedRows(c);
      if (rows.length === 0) return "There are no changes to push.";
      if (rows.some((r) => !r.prop.evidence.trim())) return "Every change needs evidence before it can be pushed.";
      return null;
    }
    case "A8": {
      const rows = changedRows(c);
      const decided = rows.filter((r) => c.review[r.country]?.[r.id]);
      const rejected = rows.filter((r) => c.review[r.country]?.[r.id]?.status === "rejected");
      if (actionId === "accept") {
        if (decided.length < rows.length) return "Mark every assumption accepted or rejected first.";
        if (rejected.length > 0) return "Some assumptions are rejected: send back for revision instead.";
      } else if (rejected.length === 0) return "Mark at least one assumption as rejected, with a comment.";
      return null;
    }
    case "A9":
      return allPass(g<Record<string, CheckResult> | undefined>("results", undefined), QA_CHECKS.consolidation.map((x) => x.id)) ? null : "Run the QA checks; all must pass.";
    case "A13":
      if (g<string[]>("notify", []).length === 0) return "Select who to notify.";
      return null;
    default:
      return null;
  }
}

/** Fills the current step with realistic sample data (also used by the walkthrough's "Do it for me"). */
export function autofill(c: GovCase, stepId: string, actionId?: string) {
  const set = (key: string, value: unknown) => {
    c.inputs[stepId] = { ...(c.inputs[stepId] ?? {}), [key]: value };
  };
  const setAll = (vals: Record<string, unknown>) => Object.entries(vals).forEach(([k, v]) => set(k, v));

  switch (stepId) {
    case "I1":
      setAll({ launch: "Mar 2027", scope: ["Germany", "France", "Italy", "Spain", "UK"], rationale: "Strategic biosimilar launch; the originator loses exclusivity in 2027 and the EU5 opportunity justifies a global forecast.", requester: "CCO Platform team" });
      break;
    case "I2":
      setAll({ owner: PEOPLE.owners[0], coowner: PEOPLE.coe[0], backup: PEOPLE.coe[1] });
      break;
    case "I3":
      setAll({ method: "Analogue curve", notes: "Use the three closest biosimilar analogs; epidemiology gap closed from registry data.", gap_epi: "Available", gap_analogs: "Available", gap_price: "Available", gap_competitor: "Gap — SME needed", gap_launch: "Available" });
      break;
    case "I4":
      setAll({ generated: true, smes: true, ...Object.fromEntries(QA_CHECKS.model.map((x) => [`qa_${x.id}`, true])) });
      break;
    case "I5":
    case "B6":
      setAll({ scenarios: ["base", "upside", "downside"], fit: "Strong fit", comment: "Strategic fit confirmed; three scenarios selected for planning." });
      break;
    case "B1":
    case "A1":
      setAll({ trigger: "Launch timing change", detail: "Regulatory launch milestone moved by two months.", affected: ["launch-delay", "time-to-peak"], evidence: "Regulatory agency correspondence, 28 Oct 2026", urgency: "Normal" });
      break;
    case "B2":
    case "A1b":
      setAll({ justification: actionId === "no" ? "Launch change is within the existing forecast tolerance." : "Launch slip and timing materially change uptake; an update is needed." });
      break;
    case "B4":
      c.draft = { "launch-delay": { value: 2, note: "Regulatory milestone moved by two months" }, "market-growth": { value: 3.8, note: "Updated IQVIA volume trend" } };
      break;
    case "B5":
      setAll({ results: evaluateChecks(c, "model") });
      break;
    case "A4":
      setAll({ days: 7, countries: ["DE", "FR", "IT"], assumptionsOpen: Object.keys(ASSUMPTION_MAP), message: "Please review the baseline and submit your market assumptions with evidence." });
      break;
    case "A5":
      setAll({ assign: Object.fromEntries(c.countries.map((k) => [k, COUNTRIES.find((x) => x.code === k)!.coleads.slice(0, 1)])), smes: [PEOPLE.smes[0]] });
      break;
    case "A6": {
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
    case "A8":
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
    case "A9":
      setAll({ results: evaluateChecks(c, "consolidation") });
      break;
    case "A13":
      setAll({ notify: ["Regions", "Countries", "Cross-functional stakeholders"], summary: "The update is final and is now the Source of Truth." });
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
