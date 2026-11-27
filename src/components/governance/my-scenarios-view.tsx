"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, FlaskConical, Info } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { FORECASTS } from "@/lib/forecast-data";
import { ASSUMPTION_MAP, fmtImpact, fmtValue } from "@/lib/governance/assumptions";
import {
  ACTOR_LABELS,
  ACTOR_NAMES,
  SCENARIO_BUILDERS,
  canBuildScenarios,
  formatDay,
  isOwner,
  scenarioNetSales,
  scenariosVisibleTo,
  type GovCase,
  type PersonalScenario,
  type ScenarioStatus,
} from "@/lib/governance/engine";
import { useGovernance } from "./governance-store";
import { Pill, STATUS } from "./scenario-lab";

const ORDER: ScenarioStatus[] = ["private", "submitted", "promoted", "returned"];

const MEANING: Record<ScenarioStatus, { what: string; next: string }> = {
  private: { what: "Saved by you. Only you can see it.", next: "Open the forecast and submit it for review when you are ready." },
  submitted: { what: "You offered it to the Forecast Owner.", next: "Waiting for the Forecast Owner to promote or return it." },
  promoted: { what: "The Forecast Owner accepted it as a candidate.", next: "Offered at Owner review. It goes into SANITY with the version only if picked there." },
  returned: { what: "The Forecast Owner sent it back with a reason.", next: "Read the reason, then edit and resubmit it, or delete it, on the forecast." },
};

type Row = { forecastId: string; product: string; c: GovCase; sc: PersonalScenario };

function changeText(c: GovCase, sc: PersonalScenario) {
  return Object.entries(sc.changes).map(([id, v]) => {
    const def = ASSUMPTION_MAP[id];
    if (!def) return null;
    return `${def.label}: ${fmtValue(def, c.assumptions[id] ?? def.baseline)} → ${fmtValue(def, v)}`;
  }).filter(Boolean).join("; ");
}

/**
 * 5.12 My scenarios: one place that lists every scenario the acting user can see, across all forecasts, with its status and what
 * happens next. Each row opens the forecast it belongs to, where the scenario is built, submitted or decided.
 */
export function MyScenariosView() {
  const { state, actor, setActor } = useGovernance();
  const [filter, setFilter] = React.useState<ScenarioStatus | "all">("all");

  const all: Row[] = FORECASTS.flatMap((f) => {
    const c = state.cases[f.id];
    return c ? scenariosVisibleTo(c, actor).map((sc) => ({ forecastId: f.id, product: f.product, c, sc })) : [];
  });
  const mine = all.filter((r) => r.sc.owner === actor);
  const forDecision = all.filter((r) => r.sc.owner !== actor && r.sc.status === "submitted" && isOwner(r.c, actor));
  const promoted = all.filter((r) => r.sc.owner !== actor && r.sc.status === "promoted");
  const shown = mine.filter((r) => filter === "all" || r.sc.status === filter);
  const countBy = (s: ScenarioStatus) => mine.filter((r) => r.sc.status === s).length;
  const ownCount = (a: typeof actor) => FORECASTS.reduce((n, f) => n + (state.cases[f.id]?.scenarios ?? []).filter((x) => x.owner === a).length, 0);

  return (
    <div className="space-y-5">
      <p className="max-w-3xl text-sm text-muted-foreground">
        Every what-if you can see, across all forecasts, in one list. A scenario is built on a forecast, stays private until its owner submits it, and never changes the working forecast or the Source of Truth.
      </p>

      <section aria-label="Viewing as" className="rounded-xl border bg-card p-4 text-sm">
        <p className="flex items-center gap-2 font-semibold text-navy-900"><Info className="size-4 text-navy-600" /> You are viewing as {ACTOR_NAMES[actor]}, {ACTOR_LABELS[actor]}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {canBuildScenarios(actor)
            ? <>You see your own scenarios in every status, and scenarios the Forecast Owner has promoted. {forDecision.length > 0 || FORECASTS.some((f) => state.cases[f.id] && isOwner(state.cases[f.id], actor)) ? "As Forecast Owner you also see the scenarios others have submitted on your forecasts, so you can decide on them." : "Other people's private scenarios are never shown."}</>
            : <>This role can look at forecasts but cannot build scenarios, so there is nothing to list. Pick a role below to see what it sees.</>}
        </p>
        <p className="mt-3 text-xs font-medium text-navy-800">See what each role sees (this is the same as the Acting as selector above)</p>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {SCENARIO_BUILDERS.map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={a === actor}
              onClick={() => setActor(a)}
              className={cn("rounded-full border px-3 py-1 text-xs font-medium transition-colors", a === actor ? "border-navy-800 bg-navy-800 text-white" : "bg-card text-navy-800 hover:bg-muted")}
            >
              {ACTOR_LABELS[a]} ({ownCount(a)})
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-[11px] text-muted-foreground">The number is how many scenarios that role has saved.</p>
      </section>

      <section aria-label="What each status means">
        <h2 className="mb-2 text-sm font-semibold text-navy-900">What the statuses mean</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {ORDER.map((s) => {
            const active = filter === s;
            return (
              <button
                key={s}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(active ? "all" : s)}
                className={cn("rounded-xl border bg-card p-3 text-left text-xs transition-colors hover:bg-muted/40", active && "border-navy-800 ring-1 ring-navy-800")}
              >
                <span className="flex items-center gap-2"><Pill status={s} /><span className="font-semibold tabular-nums text-navy-900">{countBy(s)} yours</span></span>
                <span className="mt-1.5 block text-muted-foreground">{MEANING[s].what}</span>
                <span className="mt-1 block text-navy-800">{MEANING[s].next}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-[11px] text-muted-foreground">Select a status to filter your list. Select it again to show all.</p>
      </section>

      {canBuildScenarios(actor) && (
        <>
          <section aria-label="Your scenarios" className="space-y-2">
            <h2 className="text-sm font-semibold text-navy-900">Your scenarios ({shown.length}{filter !== "all" ? ` ${STATUS[filter].label.toLowerCase()}` : ""})</h2>
            {shown.length === 0 ? (
              <div className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
                <FlaskConical className="mx-auto mb-2 size-5 text-violet-600" />
                {mine.length === 0 ? <>{ACTOR_NAMES[actor]} has not saved a scenario yet. Open a forecast and use its My scenarios card to save one.</> : <>None of your scenarios has this status.</>}
              </div>
            ) : (
              <ScenarioTable rows={shown} who="yours" />
            )}
          </section>

          {forDecision.length > 0 && (
            <section aria-label="Waiting for your decision" className="space-y-2">
              <h2 className="text-sm font-semibold text-navy-900">Waiting for your decision ({forDecision.length})</h2>
              <p className="text-xs text-muted-foreground">Submitted by others on forecasts you own. Open the forecast to promote or return each one, with a reason.</p>
              <ScenarioTable rows={forDecision} who="others" />
            </section>
          )}

          {promoted.length > 0 && (
            <section aria-label="Promoted by others" className="space-y-2">
              <h2 className="text-sm font-semibold text-navy-900">Promoted scenarios from others ({promoted.length})</h2>
              <p className="text-xs text-muted-foreground">Promoted scenarios are governed, so everyone who builds scenarios can see them.</p>
              <ScenarioTable rows={promoted} who="others" />
            </section>
          )}
        </>
      )}
    </div>
  );
}

function ScenarioTable({ rows, who }: { rows: Row[]; who: "yours" | "others" }) {
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Scenario</TableHead>
            <TableHead>Forecast</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>{who === "yours" ? "What happens next" : "Saved by"}</TableHead>
            <TableHead>2031 net sales</TableHead>
            <TableHead><span className="sr-only">Actions</span></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(({ forecastId, product, c, sc }) => {
            const r = scenarioNetSales(c, sc);
            return (
              <TableRow key={`${forecastId}-${sc.id}`} className="align-top">
                <TableCell className="min-w-[14rem] whitespace-normal">
                  <span className="font-medium text-navy-900">{sc.name}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{changeText(c, sc)}</span>
                  <span className="mt-0.5 block text-[11px] text-muted-foreground">Saved {formatDay(sc.createdDay)} · built from V{sc.basedOnVersion}</span>
                </TableCell>
                <TableCell>{product}</TableCell>
                <TableCell><Pill status={sc.status} /></TableCell>
                <TableCell className="min-w-[14rem] whitespace-normal text-xs text-muted-foreground">
                  {who === "yours" ? MEANING[sc.status].next : `${sc.ownerStamp}`}
                  {sc.decisionNote && <span className="mt-1 block rounded bg-muted/50 px-2 py-1 text-foreground"><b>{sc.decidedBy}:</b> {sc.decisionNote}</span>}
                </TableCell>
                <TableCell className="whitespace-nowrap tabular-nums">${r.netSales.toFixed(1)}M <span className="text-xs text-muted-foreground">({fmtImpact(r.delta)})</span></TableCell>
                <TableCell>
                  <Link href={`/governance/${forecastId}#my-scenarios`} className="flex items-center gap-1 whitespace-nowrap text-sm font-medium text-navy-600 hover:text-navy-800">
                    Open forecast <ArrowRight className="size-3.5" />
                  </Link>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
