"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { inputClass } from "@/components/forecast/section";
import { FlowDiagram, FlowLegend, type StepStatus } from "./flow-diagram";
import { StepDetail } from "./step-detail";
import { CaseLogTable } from "./case-log-table";
import { useGovernance } from "./governance-store";
import { ActionPanel, AuditTrail, DeadlinePanel, RoleHolders, VersionChain } from "./journey-panels";
import { getForecast } from "@/lib/forecast-data";
import { PHASES, PHASE_ORDER, rolesFor, type PhaseId } from "@/lib/governance/flow";
import { ARCHETYPES, archetypeLabel, type ArchetypeId } from "@/lib/governance/archetypes";
import { WalkthroughPanel } from "./walkthrough-panel";
import { cn } from "@/lib/utils";

export function Journey({ forecastId, walkthrough = false }: { forecastId: string; walkthrough?: boolean }) {
  const { state, actor, setArchetype, requestRegionInput } = useGovernance();
  const forecast = getForecast(forecastId);
  const c = state.cases[forecastId];
  const [viewPhase, setViewPhase] = React.useState<PhaseId | null>(null);
  const [selected, setSelected] = React.useState<string | null>(null);
  const [region, setRegion] = React.useState("Western & Central Europe");
  const [request, setRequest] = React.useState("");
  const [guideOpen, setGuideOpen] = React.useState(true);

  if (!forecast || !c) {
    return <p className="text-sm text-muted-foreground">Forecast not found. <Link href="/governance/cases" className="underline">Back to cases</Link></p>;
  }

  const phase = viewPhase ?? c.phase;
  const doneIds = new Set(c.audit.filter((a) => a.cycle === c.cycle && a.phase === c.phase && (a.kind === "step" || a.kind === "version") && a.stepId).map((a) => a.stepId as string));
  if (c.handshake.global) doneIds.add("A10");
  if (c.handshake.region) doneIds.add("A11");

  const statusOf = (id: string): StepStatus | undefined => {
    if (phase !== c.phase) return undefined;
    if (c.stepId === id || (c.stepId === "A10" && id === "A11" && !c.handshake.region) || (c.stepId === "A10" && id === "A10" && !c.handshake.global)) return "current";
    if (doneIds.has(id)) return "done";
    return undefined;
  };

  const detailId = selected ?? c.stepId ?? (phase === "initial" ? "I1" : phase === "beforeL3" ? "B1" : "A1");
  const canRequestInput = actor === "accountable" && c.lifecycle !== "afterL3";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/governance/cases" className="flex items-center gap-1 text-xs text-muted-foreground hover:text-navy-600"><ArrowLeft className="size-3" /> All forecast cases</Link>
          <h2 className="mt-1 text-xl font-bold text-navy-900">{forecast.product}</h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
            <Badge variant="outline">{PHASES[c.lifecycle].short}</Badge>
            <Badge variant="secondary">{c.version > 0 ? `Source of Truth: V${c.version}` : "No version in SANITY yet"}</Badge>
            <label className="flex items-center gap-1.5 text-muted-foreground">
              Archetype
              <select
                value={c.archetype}
                onChange={(e) => setArchetype(forecastId, e.target.value as ArchetypeId)}
                className="h-7 rounded-lg border bg-card px-2 text-xs font-medium text-navy-900 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
              >
                {ARCHETYPES.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
              </select>
            </label>
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-3">
          <div className="flex gap-1 rounded-lg bg-muted p-1 w-fit" role="tablist" aria-label="Phase">
            {PHASE_ORDER.map((p) => (
              <button
                key={p}
                role="tab"
                aria-selected={phase === p}
                onClick={() => { setViewPhase(p); setSelected(null); }}
                className={cn("rounded-md px-3 py-1.5 text-sm font-medium transition-colors", phase === p ? "bg-card text-navy-900 shadow-xs" : "text-muted-foreground hover:text-navy-700")}
              >
                {PHASES[p].short}
                {p === c.phase && c.stepId && <span className="ml-1.5 inline-block size-1.5 rounded-full bg-gold-500" />}
              </button>
            ))}
          </div>
          <FlowDiagram phase={phase} selectedId={selected} onSelect={setSelected} highlightRoles={rolesFor(actor, c.lifecycle)} statusOf={statusOf} />
          <FlowLegend />
        </div>
        <div className="space-y-4 xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:self-start xl:overflow-y-auto">
          {walkthrough && (guideOpen ? (
            <WalkthroughPanel onClose={() => setGuideOpen(false)} />
          ) : (
            <button type="button" onClick={() => setGuideOpen(true)} className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-navy-800 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-navy-700">
              <Sparkles className="size-3.5 text-gold-300" /> Resume walkthrough
            </button>
          ))}
          <ActionPanel key={`${c.stepId}-${c.cycle}`} c={c} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <VersionChain c={c} />
        <RoleHolders c={c} />
        <StepDetail stepId={detailId} archetype={c.archetype} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <DeadlinePanel c={c} />
        <AuditTrail c={c} />
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle>Region input — case log</CardTitle>
          <CardDescription>
            Before L-3 only, and only when Global asks (I8 / B10). Archetype: {archetypeLabel(c.archetype)}.
          </CardDescription>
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
