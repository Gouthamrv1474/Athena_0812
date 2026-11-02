"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ChevronDown, ChevronUp, Hourglass, Lock, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { inputClass } from "@/components/forecast/section";
import { FlowDiagram, FlowLegend } from "./flow-diagram";
import { CaseLogTable } from "./case-log-table";
import { useGovernance } from "./governance-store";
import { AuditTrail, DeadlinePanel, RoleHolders, VersionChain } from "./journey-panels";
import { CycleCompleteCard, TaskScreen } from "./screens";
import { WalkthroughPanel } from "./walkthrough-panel";
import { getForecast } from "@/lib/forecast-data";
import { ACTOR_LABELS, formatDay, type GovCase } from "@/lib/governance/engine";
import { PHASES, PHASE_ORDER, ROLES, STEP_MAP, rolesFor, stepsOf, type PhaseId } from "@/lib/governance/flow";
import { ARCHETYPES, archetypeLabel, type ArchetypeId } from "@/lib/governance/archetypes";
import { cn } from "@/lib/utils";

const HIDDEN_FROM_BAR = new Set(["I8", "B10", "A0", "A11"]);

/** Which steps have been completed in the case's current cycle. */
function doneSteps(c: GovCase) {
  const ids = new Set(c.audit.filter((a) => a.cycle === c.cycle && a.phase === c.phase && (a.kind === "step" || a.kind === "version") && a.stepId).map((a) => a.stepId as string));
  if (c.handshake.global && c.handshake.region) ids.add("A10");
  return ids;
}

function humanize(key: string) {
  return key.replace(/^gap_/, "Gap: ").replace(/^qa_/, "QA: ").replace(/([A-Z])/g, " $1").replace(/^./, (x) => x.toUpperCase());
}

function show(v: unknown): string {
  if (Array.isArray(v)) return v.join(", ");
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

/** What was captured on a step that is already done. */
function RecordCard({ c, stepId }: { c: GovCase; stepId: string }) {
  const step = STEP_MAP[stepId];
  const entries = c.audit.filter((a) => a.cycle === c.cycle && a.stepId === stepId);
  const inputs = Object.entries(c.inputs[stepId] ?? {}).filter(([k, v]) => k !== "note" && v !== "" && v !== undefined);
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
        {inputs.length > 0 && (
          <dl className="divide-y rounded-lg border">
            {inputs.map(([k, v]) => (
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

function UpcomingCard({ stepId }: { stepId: string }) {
  const step = STEP_MAP[stepId];
  return (
    <Card>
      <CardContent className="flex items-start gap-3 py-5 text-sm">
        <Hourglass className="mt-0.5 size-4 text-muted-foreground" />
        <div>
          <p className="font-semibold text-navy-900">{stepId} · {step.label}</p>
          <p className="mt-1 text-muted-foreground">Not started. Held by <b>{ROLES[step.role].label}</b>. {step.detail}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function IdleActions({ c }: { c: GovCase }) {
  const { actor, startCycle, markL3 } = useGovernance();
  const canStart = (["accountable", "stakeholders", "region"] as const).includes(actor as never);
  return (
    <Card>
      <CardContent className="space-y-2 py-5">
        {actor === "accountable" && c.lifecycle === "beforeL3" && (
          <Button variant="outline" onClick={() => markL3(c.forecastId)}>A0 · Mark L-3 reached (Assumption Owner &amp; Reviewer passes to Region)</Button>
        )}
        {canStart ? (
          <Button onClick={() => startCycle(c.forecastId)}>Request forecast update ({c.lifecycle === "afterL3" ? "A1" : "B1"})</Button>
        ) : (
          <p className="text-xs text-muted-foreground">Updates are requested yearly or on events by the Forecast Owner, or by authorised stakeholders and Region. You are acting as {ACTOR_LABELS[actor]}.</p>
        )}
      </CardContent>
    </Card>
  );
}

function ChallengeBox({ c }: { c: GovCase }) {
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

export function Journey({ forecastId, walkthrough = false }: { forecastId: string; walkthrough?: boolean }) {
  const { state, actor, setArchetype, requestRegionInput } = useGovernance();
  const forecast = getForecast(forecastId);
  const c = state.cases[forecastId];
  const [viewPhase, setViewPhase] = React.useState<PhaseId | null>(null);
  const [selected, setSelected] = React.useState<string | null>(null);
  const [showChart, setShowChart] = React.useState(false);
  const [region, setRegion] = React.useState("Western & Central Europe");
  const [request, setRequest] = React.useState("");
  const [guideOpen, setGuideOpen] = React.useState(true);

  if (!forecast || !c) {
    return <p className="text-sm text-muted-foreground">Forecast not found. <Link href="/governance" className="underline">Back to cases</Link></p>;
  }

  const phase = viewPhase ?? c.phase;
  const done = doneSteps(c);
  const bar = stepsOf(phase).filter((s) => !HIDDEN_FROM_BAR.has(s.id) && s.kind !== "optional");
  const status = (id: string): "done" | "current" | "todo" => {
    if (phase !== c.phase) return "todo";
    if (c.stepId === id) return "current";
    return done.has(id) ? "done" : "todo";
  };
  const showingCurrent = !selected || selected === c.stepId;
  const canRequestInput = actor === "accountable" && c.lifecycle !== "afterL3";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/governance" className="flex items-center gap-1 text-xs text-muted-foreground hover:text-navy-600"><ArrowLeft className="size-3" /> All forecast cases</Link>
          <h2 className="mt-1 text-xl font-bold text-navy-900">{forecast.product}</h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
            <Badge variant="outline">{PHASES[c.lifecycle].short}</Badge>
            <Badge variant="secondary">{c.version > 0 ? `Source of Truth: V${c.version} · $${c.netSales.toFixed(1)}M` : "No version in SANITY yet"}</Badge>
            <label className="flex items-center gap-1.5 text-muted-foreground">
              Archetype
              <select value={c.archetype} onChange={(e) => setArchetype(forecastId, e.target.value as ArchetypeId)} className="h-7 rounded-lg border bg-card px-2 text-xs font-medium text-navy-900 outline-none focus-visible:ring-3 focus-visible:ring-ring/40">
                {ARCHETYPES.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
              </select>
            </label>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowChart(!showChart)}>{showChart ? <ChevronUp /> : <ChevronDown />} {showChart ? "Hide" : "Show"} flow chart</Button>
      </div>

      {/* Step bar: where this forecast is in the flow */}
      <div className="space-y-2">
        <div className="flex w-fit gap-1 rounded-lg bg-muted p-1" role="tablist" aria-label="Phase">
          {PHASE_ORDER.map((p) => (
            <button key={p} role="tab" aria-selected={phase === p} onClick={() => { setViewPhase(p); setSelected(null); }} className={cn("rounded-md px-3 py-1.5 text-sm font-medium transition-colors", phase === p ? "bg-card text-navy-900 shadow-xs" : "text-muted-foreground hover:text-navy-700")}>
              {PHASES[p].short}{p === c.phase && c.stepId && <span className="ml-1.5 inline-block size-1.5 rounded-full bg-gold-500" />}
            </button>
          ))}
        </div>
        <ol className="flex flex-wrap gap-1.5" aria-label="Steps">
          {bar.map((s) => {
            const st = status(s.id);
            return (
              <li key={s.id}>
                <button
                  type="button"
                  title={`${s.id} · ${s.label}`}
                  onClick={() => setSelected(s.id)}
                  aria-current={st === "current" ? "step" : undefined}
                  className={cn(
                    "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors",
                    st === "current" && "border-gold-500 bg-gold-50 font-semibold text-navy-900 ring-1 ring-gold-400",
                    st === "done" && "border-emerald-300 bg-emerald-50 text-emerald-900",
                    st === "todo" && "bg-card text-muted-foreground hover:border-navy-300",
                    selected === s.id && "outline-2 outline-offset-1 outline-navy-500",
                  )}
                >
                  <span className="size-2 rounded-full" style={{ backgroundColor: ROLES[s.role].color }} />
                  <span className="font-semibold">{s.id === "A10" ? "A10/11" : s.id}</span>
                  <span className={cn("hidden", st === "current" && "sm:inline")}>{s.label}</span>
                  {st === "done" && <span>✓</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {showChart && (
        <div className="space-y-2">
          <FlowDiagram phase={phase} selectedId={selected} onSelect={setSelected} highlightRoles={rolesFor(actor, c.lifecycle)} statusOf={(id) => (phase === c.phase ? (c.stepId === id ? "current" : done.has(id) ? "done" : undefined) : undefined)} />
          <FlowLegend />
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-4">
          {selected && !showingCurrent && (
            <div className="flex items-center justify-between rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
              Viewing {selected}, not the current task.
              <button type="button" className="font-semibold text-navy-700 underline" onClick={() => { setSelected(null); setViewPhase(null); }}>Back to current task</button>
            </div>
          )}
          {showingCurrent ? (
            c.stepId ? <TaskScreen c={c} /> : <><CycleCompleteCard c={c} /><IdleActions c={c} /></>
          ) : (
            done.has(selected!) && phase === c.phase ? <RecordCard c={c} stepId={selected!} /> : <UpcomingCard stepId={selected!} />
          )}
          {showingCurrent && <ChallengeBox c={c} />}
        </div>
        <div className="space-y-4 xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:self-start xl:overflow-y-auto">
          {walkthrough && (guideOpen ? (
            <WalkthroughPanel onClose={() => setGuideOpen(false)} />
          ) : (
            <button type="button" onClick={() => setGuideOpen(true)} className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-navy-800 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-navy-700">
              <Sparkles className="size-3.5 text-gold-300" /> Resume walkthrough
            </button>
          ))}
          <VersionChain c={c} />
          <RoleHolders c={c} />
          <DeadlinePanel c={c} />
        </div>
      </div>

      <AuditTrail c={c} />

      <Card>
        <CardHeader className="pb-2">
          <CardTitle>Region input — case log</CardTitle>
          <CardDescription>Before L-3 only, and only when Global asks (I8 / B10). Archetype: {archetypeLabel(c.archetype)}.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {canRequestInput && (
            <div className="grid gap-2 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end">
              <label className="space-y-1 text-xs font-medium text-navy-800">Region / Country<input className={inputClass} value={region} onChange={(e) => setRegion(e.target.value)} /></label>
              <label className="space-y-1 text-xs font-medium text-navy-800">What input is needed<input className={inputClass} value={request} onChange={(e) => setRequest(e.target.value)} placeholder="Assumption Global wants Region's view on" /></label>
              <Button onClick={() => { requestRegionInput(forecastId, forecast.product, region, request); setRequest(""); }} disabled={!region.trim()}>Request region input</Button>
            </div>
          )}
          {c.lifecycle === "afterL3" && <p className="text-xs text-muted-foreground">After L-3 this role is not used: Region holds the Assumption Owner &amp; Reviewer role instead.</p>}
          <CaseLogTable forecastId={forecastId} />
        </CardContent>
      </Card>
    </div>
  );
}
