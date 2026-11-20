"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { FlowDiagram, FlowLegend } from "./flow-diagram";
import { StepDetail } from "./step-detail";
import { useGovernance } from "./governance-store";
import { PHASES, PHASE_ORDER, rolesFor, type PhaseId } from "@/lib/governance/flow";
import { PLATFORMS, SOURCES, overrideCount, type PlatformId, type SourceId } from "@/lib/governance/project-profile";
import { ACTOR_LABELS } from "@/lib/governance/engine";
import { cn } from "@/lib/utils";

export function FlowExplorer() {
  const { actor } = useGovernance();
  const [phase, setPhase] = React.useState<PhaseId>("afterL3");
  const [selected, setSelected] = React.useState<string>("A4a");
  const [platform, setPlatform] = React.useState<PlatformId>("biosimilars");
  const [source, setSource] = React.useState<SourceId>("in-house");
  const profile = { platform, source };
  const [highlight, setHighlight] = React.useState(true);

  const roles = rolesFor(actor, phase);

  return (
    <div className="space-y-4">
      <Link href="/governance/walkthrough" className="group flex items-center gap-3 rounded-xl border border-gold-300 bg-gold-50 px-4 py-3 hover:bg-gold-100">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-navy-800 text-gold-300"><Sparkles className="size-4" /></span>
        <span className="min-w-0 flex-1 text-sm">
          <span className="block font-semibold text-navy-900">See how the roles work together: guided walkthrough</span>
          <span className="block text-xs text-muted-foreground">This page is the SME chart, as a map. The walkthrough plays one update across the Forecast Owner, CoE / Co-owners, Country Team (Editor Lead and Co-lead) and Assumption Reviewer (Region), switching persona at every step.</span>
        </span>
        <ArrowRight className="size-4 text-navy-700 transition-transform group-hover:translate-x-0.5" />
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-lg bg-muted p-1" role="tablist" aria-label="Lifecycle phase">
          {PHASE_ORDER.map((p) => (
            <button
              key={p}
              role="tab"
              aria-selected={phase === p}
              onClick={() => {
                setPhase(p);
                setSelected(p === "initial" ? "I1" : p === "beforeL3" ? "B1" : "A1");
              }}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                phase === p ? "bg-card text-navy-900 shadow-xs" : "text-muted-foreground hover:text-navy-700",
              )}
            >
              {PHASES[p].short}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <label className="flex items-center gap-2">
            <span className="font-semibold">CCO Platform</span>
            <select value={platform} onChange={(e) => setPlatform(e.target.value as PlatformId)} className="h-8 rounded-lg border bg-card px-2 text-xs font-medium text-navy-900 outline-none focus-visible:ring-3 focus-visible:ring-ring/40">
              {PLATFORMS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span className="font-semibold">Product Source</span>
            <select value={source} onChange={(e) => setSource(e.target.value as SourceId)} className="h-8 rounded-lg border bg-card px-2 text-xs font-medium text-navy-900 outline-none focus-visible:ring-3 focus-visible:ring-ring/40">
              {SOURCES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={highlight} onChange={(e) => setHighlight(e.target.checked)} />
            Highlight my lanes ({ACTOR_LABELS[actor]})
          </label>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        <span className="font-semibold text-navy-800">{PHASES[phase].label}.</span> {PHASES[phase].blurb}{" "}
        {overrideCount(profile) === 0 && <span className="text-xs">No platform- or source-specific differences recorded yet; every project follows this skeleton.</span>}
      </p>

      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-3">
          <FlowDiagram phase={phase} selectedId={selected} onSelect={setSelected} highlightRoles={highlight ? roles : undefined} />
          <FlowLegend />
        </div>
        <StepDetail stepId={selected} profile={profile} />
      </div>
    </div>
  );
}
