"use client";

import * as React from "react";
import Link from "next/link";
import { ListChecks, LogOut, Map as MapIcon, RotateCcw, X } from "lucide-react";
import { SandozLockup } from "@/components/layout/brand-mark";
import { Button } from "@/components/ui/button";
import { useGovernance } from "../governance-store";
import { ActorPicker } from "./actor-picker";
import { FlowDiagram, FlowLegend } from "../flow-diagram";
import { DemoClock } from "../journey-panels";
import { getForecast } from "@/lib/forecast-data";
import { rolesFor, type PhaseId } from "@/lib/governance/flow";
import type { GovCase } from "@/lib/governance/engine";
import { doneSteps } from "@/lib/governance/progress";

/** Full-screen workspace chrome: step rail on the left, persona bar on top, the task fills the rest. */
export function WorkspaceShell({ c, rail, queue, children, title }: { c: GovCase; rail: React.ReactNode; queue: React.ReactNode; children: React.ReactNode; title?: string }) {
  const { reset, setActor, actor, setAiMode } = useGovernance();
  const f = getForecast(c.forecastId);
  const [map, setMap] = React.useState(false);
  const [steps, setSteps] = React.useState(false);
  const [mapPhase, setMapPhase] = React.useState<PhaseId>(c.phase);
  const done = doneSteps(c);

  const resetDemo = () => {
    if (!window.confirm("Reset the demo? All forecasts go back to their starting steps and the audit trails are cleared.")) return;
    reset();
    setActor("accountable");
    try {
      sessionStorage.removeItem("athena-persona-tour");
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-navy-900 focus:shadow-lg focus:ring-2 focus:ring-navy-500">Skip to main content</a>
      <aside aria-label="Workflow steps and your queue" className="hidden w-72 shrink-0 flex-col bg-sidebar text-sidebar-foreground lg:flex">
        <div className="flex items-center border-b border-sidebar-border px-4 py-4">
          <SandozLockup subtitle="Governance workspace" />
        </div>
        <div className="border-b border-sidebar-border px-4 py-3">
          <p className="text-[10px] font-semibold text-navy-300">Forecast</p>
          <p className="mt-0.5 text-sm font-semibold text-white">{f?.product}</p>
          <p className="text-[11px] text-navy-300">{f?.indication} · {f?.category}</p>
        </div>
        <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {rail}
          {queue}
        </div>
        <div className="space-y-1 border-t border-sidebar-border px-3 py-3">
          <Link href="/governance" className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs text-navy-100 hover:bg-white/8"><LogOut className="size-3.5 rotate-180" /> Exit to work list</Link>
          <Link href="/" className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs text-navy-100 hover:bg-white/8">Back to Athena dashboard</Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b bg-card px-4 lg:px-6">
          <button type="button" onClick={() => setSteps(true)} className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium text-navy-800 lg:hidden"><ListChecks className="size-4" /> Steps</button>
          <h1 className="min-w-0 flex-1 truncate text-sm font-semibold text-navy-900">{title ?? f?.product}</h1>
          <Button variant="outline" size="sm" onClick={() => setMap(true)}><MapIcon /> Flow map</Button>
          <div className="hidden items-center gap-1 rounded-lg border bg-card p-1 text-xs lg:flex" role="group" aria-label="AI services (demo control)">
            <span className="px-1.5 text-muted-foreground">AI services</span>
            {(["normal", "degraded"] as const).map((m) => (
              <button key={m} type="button" aria-pressed={(c.ai ?? "normal") === m} onClick={() => setAiMode(m)} className={`rounded-md px-2 py-1 font-medium ${(c.ai ?? "normal") === m ? (m === "degraded" ? "bg-amber-100 text-amber-900" : "bg-navy-50 text-navy-900") : "text-muted-foreground hover:text-navy-700"}`}>{m === "normal" ? "Normal" : "Degraded"}</button>
            ))}
          </div>
          <div className="hidden md:block"><DemoClock /></div>
          <button type="button" onClick={resetDemo} className="hidden items-center gap-1.5 rounded-lg border bg-card px-2.5 py-1.5 text-xs text-muted-foreground hover:border-gold-400 hover:text-foreground md:flex" title="Reset the demo to its starting state"><RotateCcw className="size-3.5 text-gold-600" /> Reset</button>
          <ActorPicker c={c} />
        </header>
        <main id="main-content" tabIndex={-1} className="flex-1 overflow-y-auto outline-none">{children}</main>
      </div>

      {steps && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-label="Workflow steps">
          <div className="flex w-80 max-w-[85vw] flex-col bg-sidebar text-sidebar-foreground shadow-2xl">
            <div className="flex items-center justify-between border-b border-sidebar-border px-4 py-3">
              <SandozLockup subtitle="Governance workspace" />
              <button type="button" onClick={() => setSteps(false)} aria-label="Close steps" className="rounded p-1 hover:bg-white/10"><X className="size-4" /></button>
            </div>
            <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4" onClick={() => setSteps(false)}>
              {rail}
              {queue}
            </div>
            <div className="space-y-1 border-t border-sidebar-border px-3 py-3 text-xs">
              <Link href="/governance" className="block rounded-md px-2 py-1.5 text-navy-100 hover:bg-white/8">Exit to work list</Link>
              <Link href="/" className="block rounded-md px-2 py-1.5 text-navy-100 hover:bg-white/8">Back to Athena dashboard</Link>
            </div>
          </div>
          <button type="button" aria-label="Close steps" className="flex-1 bg-black/50" onClick={() => setSteps(false)} />
        </div>
      )}

      {map && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/50 p-4 lg:p-10" role="dialog" aria-label="Flow map">
          <div className="mx-auto flex max-h-full w-full max-w-[1800px] flex-col overflow-hidden rounded-xl bg-card shadow-2xl">
            <div className="flex items-center gap-3 border-b px-4 py-3">
              <p className="text-sm font-semibold text-navy-900">Flow map — where this forecast is</p>
              <div className="flex gap-1 rounded-lg bg-muted p-1">
                {(["initial", "beforeL3", "afterL3"] as PhaseId[]).map((p) => (
                  <button key={p} type="button" onClick={() => setMapPhase(p)} className={`rounded-md px-3 py-1 text-xs font-medium ${mapPhase === p ? "bg-card text-navy-900 shadow-xs" : "text-muted-foreground"}`}>{p === "initial" ? "Initial" : p === "beforeL3" ? "Before L-3" : "After L-3"}</button>
                ))}
              </div>
              <button type="button" onClick={() => setMap(false)} aria-label="Close map" className="ml-auto rounded p-1 hover:bg-muted"><X className="size-4" /></button>
            </div>
            <div className="space-y-3 overflow-auto p-4">
              <FlowDiagram phase={mapPhase} highlightRoles={rolesFor(actor, c.lifecycle)} statusOf={(id) => (mapPhase === c.phase ? (c.stepId === id ? "current" : done.has(id) ? "done" : undefined) : undefined)} />
              <FlowLegend />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
