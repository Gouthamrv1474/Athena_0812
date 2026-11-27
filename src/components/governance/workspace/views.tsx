"use client";

import * as React from "react";
import { ArrowRight, CheckCircle2, Eye, Hourglass, Lock, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { inputClass } from "@/components/forecast/section";
import { useGovernance, type Handoff } from "../governance-store";
import { RangeChart } from "../screens/shared";
import { Pill } from "../screens/kit";
import { getForecast, YEARS } from "@/lib/forecast-data";
import { ASSUMPTION_MAP, COUNTRIES, COUNTRY_MAP, SCENARIOS, fmtImpact } from "@/lib/governance/assumptions";
import { ACTIVE_ACTORS, ACTOR_LABELS, ACTOR_NAMES, canAct, formatDay, scenarioOption, whyCannotMarkL3, whyCannotStartCycle, type GovCase } from "@/lib/governance/engine";
import { PHASES, ROLES, STEP_MAP } from "@/lib/governance/flow";
import { STEP_GUIDE } from "@/lib/governance/step-guide";
import { initials } from "./actor-picker";
import { cn } from "@/lib/utils";
import { PLATFORMS, SOURCES, type PlatformId, type SourceId } from "@/lib/governance/project-profile";
import { DemoClock } from "../journey-panels";

function humanize(key: string) {
  return key.replace(/^gap_/, "Gap: ").replace(/^qa_/, "QA: ").replace(/([A-Z])/g, " $1").replace(/^./, (x) => x.toUpperCase());
}

const pretty = (x: string) => ASSUMPTION_MAP[x]?.label ?? COUNTRY_MAP[x]?.name ?? SCENARIOS.find((sc) => sc.id === x)?.label ?? (x.startsWith("ps:") ? "Personal scenario" : x);

function show(v: unknown): string {
  if (Array.isArray(v)) return v.map((x) => pretty(String(x))).join(", ");
  if (v && typeof v === "object") {
    return Object.entries(v as Record<string, unknown>)
      .map(([k, x]) => {
        const r = x as { pass?: boolean };
        return `${k}: ${typeof x === "object" && x !== null ? (r.pass === undefined ? JSON.stringify(x) : r.pass ? "pass" : "fail") : String(x)}`;
      })
      .join(" · ");
  }
  if (typeof v === "boolean") return v ? "Yes" : "No";
  return String(v);
}

function inputRows(c: GovCase, stepId: string) {
  return Object.entries(c.inputs[stepId] ?? {}).filter(([k, v]) => k !== "note" && k !== "results" && v !== "" && v !== undefined && v !== false);
}

// ---------- Forecast strip ----------

export function ForecastStrip({ c, audience = false }: { c: GovCase; audience?: boolean }) {
  const { setProfile } = useGovernance();
  const f = getForecast(c.forecastId);
  const d = c.deadline;
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border bg-card px-4 py-3">
      <div className="min-w-0">
        <p className="text-base font-bold tracking-tight text-navy-900">{f?.product}</p>
        <p className="text-xs text-muted-foreground">{f?.therapyArea} · {f?.indication} · launch {f?.launch}</p>
      </div>
      <Stat label="Source of Truth" value={c.version > 0 ? `V${c.version}` : "None yet"} sub={c.version > 0 ? `$${c.netSales.toFixed(1)}M 2031 net sales` : "Not pushed to SANITY"} />
      {!audience && <Stat label="Lifecycle" value={PHASES[c.lifecycle].short} sub={c.cycle > 0 ? `Update cycle ${c.cycle}` : "Initial creation"} />}
      {!audience && d && <Stat label="Country deadline" value={d.received ? "Received" : formatDay(d.dueDay)} sub={d.escalation ? "Escalated" : d.received ? "Input in" : `${d.remindersSent.length} reminder(s) sent`} />}
      <div className="ml-auto flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <label className="flex items-center gap-1.5">
          CCO Platform
          <select value={c.platform} onChange={(e) => setProfile(c.forecastId, { platform: e.target.value as PlatformId })} className="h-7 rounded-lg border bg-card px-2 text-xs font-medium text-navy-900 outline-none">
            {PLATFORMS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-1.5">
          Product Source
          <select value={c.source} onChange={(e) => setProfile(c.forecastId, { source: e.target.value as SourceId })} className="h-7 rounded-lg border bg-card px-2 text-xs font-medium text-navy-900 outline-none">
            {SOURCES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
          </select>
        </label>
        {c.regionOwned && <Pill tone="warn">Region-owned</Pill>}
      </div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="leading-tight">
      <p className="text-[10px] font-semibold text-muted-foreground">{label}</p>
      <p className="text-sm font-semibold text-navy-900">{value}</p>
      <p className="text-[11px] text-muted-foreground">{sub}</p>
    </div>
  );
}

// ---------- Records and upcoming ----------

export function RecordCard({ c, stepId }: { c: GovCase; stepId: string }) {
  const step = STEP_MAP[stepId];
  const entries = c.audit.filter((a) => a.cycle === c.cycle && a.stepId === stepId);
  const rows = inputRows(c, stepId);
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2"><Lock className="size-4 text-muted-foreground" /> {stepId} · {step.label} <Badge variant="secondary">Completed</Badge></CardTitle>
        <CardDescription>A record of what was captured and who did it.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {entries.map((a) => (
          <div key={a.id}>
            <p className="font-medium text-navy-900">{a.action}</p>
            <p className="text-xs text-muted-foreground">{formatDay(a.day)} · {a.actor}</p>
            {a.note && <p className="mt-1 text-xs text-muted-foreground">{a.note}</p>}
          </div>
        ))}
        {rows.length > 0 && (
          <dl className="divide-y rounded-lg border">
            {rows.map(([k, v]) => (
              <div key={k} className="grid gap-1 px-3 py-2 sm:grid-cols-[200px_1fr]">
                <dt className="text-xs font-medium text-muted-foreground">{humanize(k)}</dt>
                <dd className="break-words text-sm">{show(v)}</dd>
              </div>
            ))}
          </dl>
        )}
      </CardContent>
    </Card>
  );
}

export function UpcomingCard({ c, stepId }: { c: GovCase; stepId: string }) {
  const step = STEP_MAP[stepId];
  return (
    <Card>
      <CardContent className="flex items-start gap-3 py-5 text-sm">
        <Hourglass className="mt-0.5 size-4 text-muted-foreground" />
        <div>
          <p className="font-semibold text-navy-900">{stepId} · {step.label}</p>
          <p className="mt-1 text-muted-foreground">Not started. Held by <b>{ROLES[step.role].label}</b> ({c.holders[step.role].join(", ") || "not yet assigned"}).</p>
          <p className="mt-2 text-muted-foreground">{STEP_GUIDE[stepId]?.purpose ?? step.detail}</p>
        </div>
      </CardContent>
    </Card>
  );
}

// ---------- Handoff ----------

export function HandoffCard({ c, handoff, onContinue, label }: { c: GovCase; handoff: Handoff; onContinue: (who: ReturnType<typeof nextWho>) => void; label?: string }) {
  const { state } = useGovernance();
  const from = STEP_MAP[handoff.fromStep];
  const rows = inputRows(c, handoff.fromStep).slice(0, 6);
  const entry = [...c.audit].reverse().find((a) => a.kind === "step" && a.stepId === handoff.fromStep);
  const last = c.audit[c.audit.length - 1];
  const next = c.stepId ? STEP_MAP[c.stepId] : null;
  const who = nextWho(state, c);
  return (
    <Card className="mx-auto max-w-3xl border-emerald-300">
      <CardContent className="space-y-5 py-8">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><CheckCircle2 className="size-6" /></span>
          <div>
            <p className="text-lg font-semibold text-navy-900">{handoff.fromStep} · {from.label} submitted</p>
            <p className="text-sm text-muted-foreground">{ACTOR_NAMES[handoff.byActor]} · {ACTOR_LABELS[handoff.byActor]}{entry?.note ? ` — “${entry.note}”` : ""}</p>
          </div>
        </div>

        {rows.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-muted-foreground">What was submitted</p>
            <dl className="divide-y rounded-lg border text-sm">
              {rows.map(([k, v]) => (
                <div key={k} className="grid gap-1 px-3 py-2 sm:grid-cols-[180px_1fr]"><dt className="text-xs font-medium text-muted-foreground">{humanize(k)}</dt><dd className="break-words">{show(v)}</dd></div>
              ))}
            </dl>
          </div>
        )}
        {last?.kind === "version" && (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{last.action}</p>
        )}

        <div className="rounded-lg bg-muted/40 p-4">
          <p className="text-[11px] font-semibold text-muted-foreground">Now with</p>
          {next ? (
            <div className="mt-2 flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-navy-800 text-sm font-bold text-gold-300">{who ? initials(ACTOR_NAMES[who]) : "?"}</span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-navy-900">{next.id} · {next.label}</p>
                <p className="text-xs text-muted-foreground">{ROLES[next.role].label}{who ? ` · ${ACTOR_NAMES[who]}` : ""}</p>
                <p className="mt-1.5 text-sm text-muted-foreground">{STEP_GUIDE[next.id]?.purpose ?? next.detail}</p>
              </div>
            </div>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">The cycle is complete. {c.version > 0 && <>V{c.version} is the Source of Truth (${c.netSales.toFixed(1)}M 2031 net sales).</>}</p>
          )}
        </div>

        <div className="flex justify-end">
          <Button className="h-10" onClick={() => onContinue(who)}>
            {label ?? (who ? `Continue as ${ACTOR_NAMES[who]}` : "Continue")} <ArrowRight />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function nextWho(state: Parameters<typeof canAct>[0], c: GovCase) {
  if (!c.stepId) return undefined;
  return ACTIVE_ACTORS.find((a) => canAct(state, c, a));
}

// ---------- Idle between cycles ----------

/** A button that stays visible when it cannot be used and says why, next to the button, in words the screen reader reads too. */
function GatedButton({ reason, onClick, variant, children }: { reason: string | null; onClick: () => void; variant?: "outline"; children: React.ReactNode }) {
  const id = React.useId();
  return (
    <div className="space-y-1">
      <Button variant={variant} disabled={!!reason} aria-describedby={reason ? id : undefined} onClick={onClick}>{children}</Button>
      {reason && <p id={id} className="flex max-w-md items-start gap-1.5 text-xs text-amber-800"><Lock aria-hidden="true" className="mt-0.5 size-3 shrink-0" /> {reason}</p>}
    </div>
  );
}

export function IdleView({ c }: { c: GovCase }) {
  const { actor, startCycle, markL3 } = useGovernance();
  const v = c.versions[c.versions.length - 1];
  const startReason = whyCannotStartCycle(c, actor);
  const l3Reason = whyCannotMarkL3(c, actor);
  return (
    <Card className="mx-auto max-w-3xl">
      <CardContent className="space-y-4 py-8 text-sm">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 size-6 text-emerald-600" />
          <div>
            <p className="text-lg font-semibold text-navy-900">No task in progress</p>
            <p className="mt-1 text-muted-foreground">
              {v ? <>The latest cycle ended with <b>V{v.n}</b> as the Source of Truth (${v.netSales.toFixed(1)}M 2031 net sales, pushed {formatDay(v.day)}). </> : null}
              Forecasts are updated or confirmed at least once a year, or when an event triggers a request.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-start gap-4">
          {c.lifecycle === "beforeL3" && (
            <GatedButton variant="outline" reason={l3Reason} onClick={() => markL3(c.forecastId)}>A0 · Mark L-3 reached (Assumption Reviewer passes to Region)</GatedButton>
          )}
          <GatedButton reason={startReason} onClick={() => startCycle(c.forecastId)}><Send /> Raise a forecast update request ({c.lifecycle === "afterL3" ? "A1" : "B1"})</GatedButton>
        </div>
      </CardContent>
    </Card>
  );
}

// ---------- Challenge ----------

export function ChallengeBox({ c }: { c: GovCase }) {
  const { actor, challenge } = useGovernance();
  const [note, setNote] = React.useState("");
  if (actor !== "accountable" || !c.stepId) return null;
  return (
    <details className="rounded-lg border bg-card p-3">
      <summary className="cursor-pointer text-xs font-semibold text-navy-800">Global can challenge assumptions at any stage</summary>
      <div className="mt-2 flex gap-2">
        <input className={inputClass} placeholder="Challenge or comment (recorded in the audit trail)" value={note} onChange={(e) => setNote(e.target.value)} />
        <Button variant="outline" disabled={!note.trim()} onClick={() => { challenge(c.forecastId, note); setNote(""); }}>Raise</Button>
      </div>
    </details>
  );
}

// ---------- Audience: published view ----------

export function AudienceView({ c }: { c: GovCase }) {
  const [level, setLevel] = React.useState<"global" | "country">("global");
  const f = getForecast(c.forecastId);
  const picked = (c.inputs.B6?.scenarios ?? c.inputs.I5?.scenarios ?? ["base", "upside", "downside"]) as string[];
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex items-start gap-3 rounded-xl border bg-muted/40 p-4 text-sm">
        <Eye className="mt-0.5 size-5 text-muted-foreground" />
        <div>
          <p className="font-semibold text-navy-900">Published forecast — read only</p>
          <p className="text-muted-foreground">You see the current Source of Truth only (stored in SANITY with its scenarios), never an in-progress draft. You cannot edit, comment or approve. Access is granted by the Forecast Owner.</p>
        </div>
      </div>
      {c.version === 0 ? (
        <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">{f?.product} has no published version yet.</CardContent></Card>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-4">
            {[{ l: "Published version", v: `V${c.version}` }, { l: "2031 net sales", v: `$${c.netSales.toFixed(1)}M` }, { l: "Last published", v: formatDay(c.versions[c.versions.length - 1].day) }, { l: "Status", v: "Current" }].map((k) => (
              <div key={k.l} className="rounded-lg border bg-card p-3"><p className="text-[10px] font-semibold text-muted-foreground">{k.l}</p><p className="mt-1 text-lg font-bold text-navy-900">{k.v}</p></div>
            ))}
          </div>
          <Card>
            <CardHeader className="pb-2"><CardTitle>Net sales outlook</CardTitle><CardDescription>Fan chart of the published version: P50 with P25–P75 and P10–P90 bands, USD m.</CardDescription></CardHeader>
            <CardContent><RangeChart base={c.netSales} /></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle>Roll-up</CardTitle>
                <div className="flex gap-1 rounded-lg bg-muted p-1">
                  {(["global", "country"] as const).map((l) => <button key={l} type="button" onClick={() => setLevel(l)} className={cn("rounded-md px-3 py-1 text-xs font-medium", level === l ? "bg-card text-navy-900 shadow-xs" : "text-muted-foreground")}>{l === "global" ? "Global" : "By country"}</button>)}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <table className="w-full text-sm">
                <thead className="border-b text-left text-[11px] text-muted-foreground"><tr><th className="py-1.5">{level === "global" ? "Scope" : "Country"}</th><th className="py-1.5 text-right">2031 net sales</th><th className="py-1.5 text-right">Share</th></tr></thead>
                <tbody className="divide-y">
                  {level === "global" ? (
                    <tr><td className="py-1.5">Global</td><td className="py-1.5 text-right tabular-nums">${c.netSales.toFixed(1)}M</td><td className="py-1.5 text-right">100%</td></tr>
                  ) : COUNTRIES.map((k) => <tr key={k.code}><td className="py-1.5">{k.name}</td><td className="py-1.5 text-right tabular-nums">${(c.netSales * k.weight).toFixed(1)}M</td><td className="py-1.5 text-right">{Math.round(k.weight * 100)}%</td></tr>)}
                </tbody>
              </table>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle>Selected scenarios</CardTitle></CardHeader>
            <CardContent>
              <ul className="grid gap-2 sm:grid-cols-3">
                {picked.map((id) => { const s = scenarioOption(c, id); return s ? <li key={id} className="rounded-lg border p-3 text-sm"><p className="font-semibold text-navy-900">{s.label}</p><p className="text-lg font-bold tabular-nums text-navy-800">${(c.netSales * s.multiplier).toFixed(0)}M</p><p className="text-xs text-muted-foreground">{YEARS[YEARS.length - 1]} net sales</p></li> : null; })}
              </ul>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

// ---------- Stakeholder: request tracker ----------

const STAGES = [
  { id: "request", label: "Request submitted", steps: ["A1", "B1"] },
  { id: "decision", label: "Owner decision", steps: ["A2", "B2"] },
  { id: "update", label: "Baseline and update", steps: ["A4", "B4", "B5"] },
  { id: "countries", label: "Countries update assumptions", steps: ["A4a", "A5", "A6", "A7", "A8"] },
  { id: "review", label: "Region review and QA", steps: ["A9", "A10", "B6", "B7"] },
  { id: "handshake", label: "Global and Region confirm", steps: ["A11"] },
  { id: "published", label: "Pushed to SANITY and notified", steps: ["A13"] },
];

export function StakeholderView({ c }: { c: GovCase }) {
  const { state, actor } = useGovernance();
  const req = (c.inputs.A1 ?? c.inputs.B1 ?? {}) as Record<string, unknown>;
  const stageIdx = c.stepId ? Math.max(0, STAGES.findIndex((s) => s.steps.includes(c.stepId!))) : STAGES.length;
  const mine = c.stepId ? canAct(state, c, actor) : false;
  if (mine) return null;
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Card>
        <CardHeader className="pb-2"><CardTitle>Your update request</CardTitle><CardDescription>You can ask for an update and supply evidence. Decisions and changes are made by the Forecast Owner, CoE and Region.</CardDescription></CardHeader>
        <CardContent className="space-y-3 text-sm">
          {req.trigger ? (
            <div className="rounded-lg border bg-muted/30 p-3">
              <p><b>{String(req.trigger)}</b> · urgency {String(req.urgency ?? "Normal")}</p>
              <p className="mt-1 text-muted-foreground">{String(req.detail ?? "")}</p>
              {req.evidence ? <p className="mt-1 text-xs text-muted-foreground">Evidence: {String(req.evidence)}</p> : null}
            </div>
          ) : <p className="text-muted-foreground">No request has been raised in the current cycle.</p>}
          <ol className="space-y-2">
            {STAGES.map((s, i) => {
              const done = i < stageIdx;
              const cur = i === stageIdx;
              return (
                <li key={s.id} className={cn("flex items-center gap-3 rounded-lg border px-3 py-2", cur && "border-gold-400 bg-gold-50", done && "border-emerald-300 bg-emerald-50")}>
                  <span className={cn("flex size-6 items-center justify-center rounded-full text-xs font-bold", done ? "bg-emerald-600 text-white" : cur ? "bg-gold-500 text-white" : "bg-muted text-muted-foreground")}>{done ? "✓" : i + 1}</span>
                  <span className={cn("flex-1", cur && "font-semibold text-navy-900")}>{s.label}</span>
                  {cur && c.stepId && <span className="text-xs text-muted-foreground">With {ROLES[STEP_MAP[c.stepId].role].short}{c.holders[STEP_MAP[c.stepId].role][0] ? ` · ${c.holders[STEP_MAP[c.stepId].role][0]}` : ""}</span>}
                </li>
              );
            })}
          </ol>
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">You are notified of the approved outcome. <DemoClock /></div>
        </CardContent>
      </Card>
      {!c.stepId && <IdleView c={c} />}
    </div>
  );
}

export { fmtImpact };
