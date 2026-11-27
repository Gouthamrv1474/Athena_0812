"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, FlaskConical, Lock, Send, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { inputClass } from "@/components/forecast/section";
import { cn } from "@/lib/utils";
import { ASSUMPTIONS, ASSUMPTION_MAP, fmtImpact, fmtValue, impactOf } from "@/lib/governance/assumptions";
import {
  ACTOR_LABELS,
  ACTOR_NAMES,
  canBuildScenarios,
  cleanScenarioChanges,
  formatDay,
  isOwner,
  scenarioNetSales,
  scenariosVisibleTo,
  whyCannotSaveScenario,
  type GovCase,
  type PersonalScenario,
  type ScenarioStatus,
} from "@/lib/governance/engine";
import { useGovernance } from "./governance-store";

export const STATUS: Record<ScenarioStatus, { label: string; tone: string; hint: string }> = {
  private: { label: "Private", tone: "bg-slate-200 text-slate-800", hint: "Only its owner can see it. Not governed." },
  submitted: { label: "Submitted", tone: "bg-amber-200 text-amber-900", hint: "Visible to its owner and the Forecast Owner. Awaiting a decision." },
  promoted: { label: "Promoted", tone: "bg-emerald-200 text-emerald-900", hint: "A governed candidate for the next version's scenarios." },
  returned: { label: "Returned", tone: "bg-red-200 text-red-900", hint: "Sent back by the Forecast Owner with a reason." },
};

export function Pill({ status }: { status: ScenarioStatus }) {
  const s = STATUS[status];
  return <span title={s.hint} className={cn("rounded px-1.5 py-0.5 text-[10px] font-semibold", s.tone)}>{s.label}</span>;
}

function Fact({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-lg border bg-muted/30 px-3 py-2">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-sm font-semibold text-navy-900">{value}</p>
      <p className="text-[11px] text-emerald-800">{sub}</p>
    </div>
  );
}

function ChangeList({ c, sc }: { c: GovCase; sc: PersonalScenario }) {
  return (
    <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
      {Object.entries(sc.changes).map(([id, v]) => {
        const def = ASSUMPTION_MAP[id];
        if (!def) return null;
        const from = c.assumptions[id] ?? def.baseline;
        return <li key={id}>{def.label}: {fmtValue(def, from)} → <span className="font-medium text-navy-900">{fmtValue(def, v)}</span> ({fmtImpact(impactOf(def, from, v))})</li>;
      })}
    </ul>
  );
}

function ScenarioRow({ c, sc, children }: { c: GovCase; sc: PersonalScenario; children?: React.ReactNode }) {
  const result = scenarioNetSales(c, sc);
  return (
    <li className="rounded-lg border p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-navy-900">{sc.name}</span>
        <Pill status={sc.status} />
        <span className="ml-auto text-xs tabular-nums text-muted-foreground">2031 net sales ${result.netSales.toFixed(1)}M ({fmtImpact(result.delta)} vs Source of Truth)</span>
      </div>
      <p className="mt-0.5 text-[11px] text-muted-foreground">
        Saved {formatDay(sc.createdDay)} by {sc.ownerStamp} · built from V{sc.basedOnVersion}
        {sc.submittedDay !== undefined && <> · submitted {formatDay(sc.submittedDay)}</>}
      </p>
      <ChangeList c={c} sc={sc} />
      {sc.carriedIn && sc.carriedIn.length > 0 && <p className="mt-1 rounded bg-emerald-50 px-2 py-1 text-xs text-emerald-900">Picked at Owner review and stored in SANITY with {sc.carriedIn.map((n) => `V${n}`).join(", ")}.</p>}
      {sc.decisionNote && <p className="mt-1 rounded bg-muted/50 px-2 py-1 text-xs"><b>{sc.status === "promoted" ? "Promoted" : "Returned"} {sc.decidedDay !== undefined && formatDay(sc.decidedDay)} by {sc.decidedBy}:</b> {sc.decisionNote}</p>}
      {children}
    </li>
  );
}

/**
 * 5.12 User-specific scenarios. A scenario is a what-if that belongs to one user: saved under their name with a date and the
 * version it was built from, private until they submit it, and promoted or returned by the Forecast Owner. Saving, submitting
 * or promoting one never changes the working forecast or the Source of Truth.
 */
export function ScenarioLab({ c }: { c: GovCase }) {
  const { actor, saveScenario, submitScenario, decideScenario, deleteScenario } = useGovernance();
  const [values, setValues] = React.useState<Record<string, string>>({});
  const [name, setName] = React.useState("");
  const [notes, setNotes] = React.useState<Record<string, string>>({});

  // The card only exists once the governance state has loaded, which is after the browser tried to follow #my-scenarios.
  // The content above it keeps loading for a moment, so the scroll is repeated briefly until the layout settles.
  React.useEffect(() => {
    if (window.location.hash !== "#my-scenarios") return;
    const go = () => document.getElementById("my-scenarios")?.scrollIntoView();
    go();
    const timers = [200, 600, 1200].map((ms) => window.setTimeout(go, ms));
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  if (!canBuildScenarios(actor)) return null;

  const changes = Object.fromEntries(Object.entries(values).filter(([, v]) => v.trim() !== "").map(([id, v]) => [id, Number(v)]));
  const clean = cleanScenarioChanges(c, changes);
  const preview = scenarioNetSales(c, { changes: clean });
  const why = whyCannotSaveScenario(c, actor, name, changes);
  const visible = scenariosVisibleTo(c, actor);
  const mine = visible.filter((x) => x.owner === actor);
  const forDecision = isOwner(c, actor) ? visible.filter((x) => x.owner !== actor && x.status === "submitted") : [];
  const promotedByOthers = visible.filter((x) => x.owner !== actor && x.status === "promoted");
  const pending = Object.keys(c.draft).length;

  return (
    <Card id="my-scenarios" className="scroll-mt-20">
      <CardHeader className="pb-2">
        <CardTitle className="flex flex-wrap items-center gap-2">
          <FlaskConical className="size-4 text-violet-600" /> My scenarios
          <Link href="/governance/my-scenarios" className="ml-auto flex items-center gap-1.5 rounded-lg bg-navy-800 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-800">
            See all my scenarios across forecasts <ArrowRight className="size-3.5" />
          </Link>
        </CardTitle>
        <CardDescription>
          Try a what-if without touching the forecast. A scenario belongs to the person who saves it, stays private until its owner submits it, and never changes the working forecast or the Source of Truth.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-3">
          <Fact label="Working forecast" value={c.stepId ? `V${c.version + 1} draft in Athena` : "No cycle in progress"} sub={`Unchanged${c.stepId ? ` · ${pending} pending change${pending === 1 ? "" : "s"}` : ""}`} />
          <Fact label="Source of Truth" value={c.version > 0 ? `V${c.version} · $${c.netSales.toFixed(1)}M` : "None yet"} sub="Unchanged · stored in SANITY" />
          <Fact label="Who can see your scenarios" value={`Only you (${ACTOR_NAMES[actor]})`} sub={`${ACTOR_LABELS[actor]} · until you submit`} />
        </div>

        <section aria-label="New scenario" className="space-y-2 rounded-lg border border-dashed p-3">
          <p className="text-sm font-semibold text-navy-900">New scenario</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-xs">
              <thead>
                <tr className="text-left text-muted-foreground">
                  <th scope="col" className="py-1 pr-2 font-medium">Assumption</th>
                  <th scope="col" className="py-1 pr-2 font-medium">Source of Truth</th>
                  <th scope="col" className="py-1 pr-2 font-medium">Your value</th>
                  <th scope="col" className="py-1 text-right font-medium">Effect on 2031 net sales</th>
                </tr>
              </thead>
              <tbody>
                {ASSUMPTIONS.map((def) => {
                  const sot = c.assumptions[def.id] ?? def.baseline;
                  const typed = values[def.id];
                  const num = typed !== undefined && typed.trim() !== "" ? Number(typed) : sot;
                  const changed = Number.isFinite(num) && num !== sot;
                  return (
                    <tr key={def.id} className="border-t">
                      <th scope="row" className="py-1.5 pr-2 text-left font-medium text-navy-900">{def.label}</th>
                      <td className="py-1.5 pr-2 tabular-nums text-muted-foreground">{fmtValue(def, sot)}</td>
                      <td className="py-1.5 pr-2">
                        <input
                          type="number"
                          inputMode="decimal"
                          step={def.step}
                          aria-label={`Your value for ${def.label}`}
                          placeholder={String(sot)}
                          value={typed ?? ""}
                          onChange={(e) => setValues((v) => ({ ...v, [def.id]: e.target.value }))}
                          className={cn(inputClass, "h-8 w-24", changed && "border-violet-500 ring-1 ring-violet-500")}
                        />
                      </td>
                      <td className={cn("py-1.5 text-right tabular-nums", changed ? (impactOf(def, sot, num) < 0 ? "text-red-700" : "text-emerald-700") : "text-muted-foreground")}>{changed ? fmtImpact(impactOf(def, sot, num)) : "-"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="min-w-[14rem] flex-1 space-y-1 text-xs font-medium text-navy-800">Scenario name
              <input className={inputClass} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="For example: Slower uptake" />
            </label>
            <Button disabled={!!why} onClick={() => { saveScenario(c.forecastId, name, changes); setValues({}); setName(""); }}>Save as my scenario</Button>
          </div>
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {Object.keys(clean).length > 0 ? <>This scenario: 2031 net sales <b className="text-navy-900">${preview.netSales.toFixed(1)}M</b> ({fmtImpact(preview.delta)} vs the Source of Truth). </> : null}
            {why ?? "Saving keeps it private to you. Nothing in the forecast changes."}
          </p>
        </section>

        <section aria-label="Your scenarios" className="space-y-2">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-navy-900"><Lock className="size-3.5" /> Your scenarios ({mine.length})</p>
          {mine.length === 0 && <p className="text-xs text-muted-foreground">You have not saved a scenario on this forecast yet.</p>}
          <ul className="space-y-2">
            {mine.map((sc) => (
              <ScenarioRow key={sc.id} c={c} sc={sc}>
                {(sc.status === "private" || sc.status === "returned") && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => submitScenario(c.forecastId, sc.id)}><Send /> {sc.status === "returned" ? "Resubmit for review" : "Submit for review"}</Button>
                    <Button size="sm" variant="outline" onClick={() => deleteScenario(c.forecastId, sc.id)}><Trash2 /> Delete</Button>
                  </div>
                )}
                {sc.status === "submitted" && <p className="mt-1 text-xs text-muted-foreground">Waiting for the Forecast Owner. You can no longer edit or delete it.</p>}
              </ScenarioRow>
            ))}
          </ul>
        </section>

        {forDecision.length > 0 && (
          <section aria-label="Submitted for your decision" className="space-y-2">
            <p className="text-sm font-semibold text-navy-900">Submitted for your decision ({forDecision.length})</p>
            <ul className="space-y-2">
              {forDecision.map((sc) => {
                const note = notes[sc.id] ?? "";
                return (
                  <ScenarioRow key={sc.id} c={c} sc={sc}>
                    <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_auto_auto] sm:items-end">
                      <label className="space-y-1 text-xs font-medium text-navy-800">Rationale (required)
                        <input className={inputClass} value={note} onChange={(e) => setNotes((n) => ({ ...n, [sc.id]: e.target.value }))} placeholder="Why promote it, or why return it" />
                      </label>
                      <Button size="sm" disabled={!note.trim()} onClick={() => decideScenario(c.forecastId, sc.id, "promote", note)}><CheckCircle2 /> Promote</Button>
                      <Button size="sm" variant="outline" disabled={!note.trim()} onClick={() => decideScenario(c.forecastId, sc.id, "return", note)}><Undo2 /> Return</Button>
                    </div>
                  </ScenarioRow>
                );
              })}
            </ul>
          </section>
        )}

        {promotedByOthers.length > 0 && (
          <section aria-label="Promoted scenarios" className="space-y-2">
            <p className="text-sm font-semibold text-navy-900">Promoted scenarios ({promotedByOthers.length})</p>
            <ul className="space-y-2">{promotedByOthers.map((sc) => <ScenarioRow key={sc.id} c={c} sc={sc} />)}</ul>
          </section>
        )}

        <p className="rounded-lg bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          Other users&apos; private scenarios are not visible to you. A promoted scenario is offered to the Forecast Owner at Owner review, and travels into SANITY with the version only if it is picked there. The Source of Truth changes only when a final version is approved and pushed to SANITY.
          To see the isolation, switch <b>Acting as</b> to another role and back.
        </p>
      </CardContent>
    </Card>
  );
}
