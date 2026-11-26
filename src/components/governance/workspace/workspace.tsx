"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { inputClass } from "@/components/forecast/section";
import { CaseLogTable } from "../case-log-table";
import { useGovernance } from "../governance-store";
import { AuditTrail, DeadlinePanel, RoleHolders, VersionChain } from "../journey-panels";
import { ScenarioLab } from "../scenario-lab";
import { TaskScreen } from "../screens";
import { TaskGuide } from "./guide";
import { StepRail, QueueList } from "./rail";
import { WorkspaceShell } from "./shell";
import { AudienceView, ChallengeBox, ForecastStrip, HandoffCard, IdleView, RecordCard, StakeholderView, UpcomingCard } from "./views";
import { TriangleAlert } from "lucide-react";
import { getForecast } from "@/lib/forecast-data";
import { canAct } from "@/lib/governance/engine";
import { profileLabel } from "@/lib/governance/project-profile";
import { doneSteps } from "@/lib/governance/progress";
import { PHASES } from "@/lib/governance/flow";

/** What the walkthrough hands to the workspace so the story bar and the handoff can drive the same flow. */
export type StoryApi = { next: () => void; bar: React.ReactNode; nextLabel?: string };

function CaseLogCard({ forecastId }: { forecastId: string }) {
  const { state, actor, requestRegionInput } = useGovernance();
  const c = state.cases[forecastId];
  const f = getForecast(forecastId);
  const [region, setRegion] = React.useState("Western & Central Europe");
  const [request, setRequest] = React.useState("");
  const has = state.caseLog.some((r) => r.forecastId === forecastId);
  if (!c || (c.lifecycle === "afterL3" && !has)) return null;
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle>Region input — case log</CardTitle>
        <CardDescription>Before L-3 only, and only when Global asks (I8 / B4a). {profileLabel(c)}.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {actor === "accountable" && c.lifecycle !== "afterL3" && (
          <div className="grid gap-2 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end">
            <label className="space-y-1 text-xs font-medium text-navy-800">Region / Country
              <select className={inputClass} value={region} onChange={(e) => setRegion(e.target.value)}>
                <option value="Western & Central Europe">Western &amp; Central Europe (Region)</option>
                <option value="United States">United States (no regional structure: direct to Global)</option>
                <option value="Canada">Canada (no regional structure: direct to Global)</option>
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-navy-800">What input is needed<input className={inputClass} value={request} onChange={(e) => setRequest(e.target.value)} placeholder="Assumption Global wants Region's view on" /></label>
            <Button disabled={!region.trim()} onClick={() => { requestRegionInput(forecastId, f?.product ?? forecastId, region, request); setRequest(""); }}>Request region input</Button>
          </div>
        )}
        <CaseLogTable forecastId={forecastId} />
      </CardContent>
    </Card>
  );
}

export function Workspace({ forecastId, story }: { forecastId: string; story?: StoryApi }) {
  const { state, actor, handoff, clearHandoff, setActor } = useGovernance();
  const c = state.cases[forecastId];
  const [selected, setSelected] = React.useState<string | null>(null);

  if (!c) {
    return <div className="p-10 text-sm text-muted-foreground">Forecast not found. <Link href="/governance" className="underline">Back to work list</Link></div>;
  }

  const showHandoff = !!handoff && handoff.forecastId === forecastId;
  const onContinue = (who?: Parameters<typeof setActor>[0]) => {
    clearHandoff();
    setSelected(null);
    if (story) story.next();
    else if (who) setActor(who);
  };

  const done = doneSteps(c);
  const turn = c.stepId ? canAct(state, c, actor) : false;
  const taskMode = !showHandoff && actor !== "audience" && !(actor === "stakeholders" && !turn);
  const viewing = selected && selected !== c.stepId ? selected : null;

  let main: React.ReactNode;
  if (showHandoff) main = <HandoffCard c={c} handoff={handoff!} onContinue={onContinue} label={story?.nextLabel} />;
  else if (actor === "audience") main = <AudienceView c={c} />;
  else if (actor === "stakeholders" && !turn) main = <StakeholderView c={c} />;
  else if (viewing) main = done.has(viewing) ? <RecordCard c={c} stepId={viewing} /> : <UpcomingCard c={c} stepId={viewing} />;
  else if (c.stepId) main = <TaskScreen c={c} />;
  else main = <IdleView c={c} />;

  const title = actor === "audience" ? `${getForecast(forecastId)?.product} · Published forecast` : `${getForecast(forecastId)?.product} · ${PHASES[c.lifecycle].short}${c.stepId ? ` · ${c.stepId}` : ""}`;

  return (
    <WorkspaceShell
      c={c}
      title={title}
      rail={actor === "audience" ? <p className="px-1 text-xs text-navy-300">Audience members see published forecasts only, not in-progress steps.</p> : <StepRail c={c} selected={selected} onSelect={setSelected} />}
      queue={<QueueList currentId={forecastId} />}
    >
      <div className="mx-auto w-full max-w-[1600px] space-y-4 p-4 lg:p-6">
        {story?.bar}
        {c.ai === "degraded" && actor !== "audience" && (
          <div role="alert" className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            <TriangleAlert className="mt-0.5 size-5 shrink-0" />
            <p><b>Degraded mode.</b> AI suggestions and generated summaries are unavailable; the last successful results are shown and marked stale. Manual steps continue to work. The Forecast Owner must acknowledge any version prepared in this mode before it is pushed to SANITY.</p>
          </div>
        )}
        <ForecastStrip c={c} audience={actor === "audience"} />
        {viewing && (
          <div className="flex items-center justify-between rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
            Viewing {viewing}, not the current task.
            <button type="button" className="font-semibold text-navy-700 underline" onClick={() => setSelected(null)}>Back to current task</button>
          </div>
        )}
        {taskMode && !viewing && c.stepId ? (
          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4">
              {main}
              <ChallengeBox c={c} />
              <CaseLogCard forecastId={forecastId} />
              {!story && !showHandoff && <ScenarioLab c={c} />}
            </div>
            <aside className="space-y-4">
              <TaskGuide c={c} />
              <VersionChain c={c} />
              <RoleHolders c={c} />
              <DeadlinePanel c={c} />
              <AuditTrail c={c} />
            </aside>
          </div>
        ) : (
          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4">
              {main}
              {taskMode && <CaseLogCard forecastId={forecastId} />}
              {!story && !showHandoff && <ScenarioLab c={c} />}
            </div>
            <aside className="space-y-4">
              <VersionChain c={c} hideDraft={actor === "audience"} />
              {actor !== "audience" && <><RoleHolders c={c} /><DeadlinePanel c={c} /><AuditTrail c={c} /></>}
            </aside>
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
