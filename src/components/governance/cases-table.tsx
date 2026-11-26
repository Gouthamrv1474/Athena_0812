"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FORECASTS } from "@/lib/forecast-data";
import { PHASES, ROLES, STEP_MAP } from "@/lib/governance/flow";
import { platformLabel, sourceLabel } from "@/lib/governance/project-profile";
import { ACTIVE_ACTORS, ACTOR_LABELS, canAct, formatDay, stepOf, waitingOn } from "@/lib/governance/engine";
import { useGovernance } from "./governance-store";
import { DemoClock } from "./journey-panels";

export function CasesTable() {
  const { state, actor, setActor } = useGovernance();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-3xl text-sm text-muted-foreground">
          Every forecast moves through the same flow, one cycle at a time. Pick who you are acting as, then open a forecast where it is your turn to work its screen.
        </p>
        <DemoClock />
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Forecast</TableHead>
              <TableHead>CCO Platform</TableHead>
              <TableHead>Product Source</TableHead>
              <TableHead>Lifecycle</TableHead>
              <TableHead>Current step</TableHead>
              <TableHead>Waiting on</TableHead>
              <TableHead>Your turn?</TableHead>
              <TableHead>Source of Truth</TableHead>
              <TableHead>Country deadline</TableHead>
              <TableHead><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {FORECASTS.map((f) => {
              const c = state.cases[f.id];
              if (!c) return null;
              const step = stepOf(c);
              const waiting = waitingOn(state, c);
              const d = c.deadline;
              return (
                <TableRow key={f.id}>
                  <TableCell className="font-medium text-navy-900">{f.product}</TableCell>
                  <TableCell>{platformLabel(c.platform)}</TableCell>
                  <TableCell>{sourceLabel(c.source)}{c.regionOwned ? " · Region-owned" : ""}</TableCell>
                  <TableCell>{PHASES[c.lifecycle].short}</TableCell>
                  <TableCell>
                    {step ? (
                      <span><span className="font-semibold">{step.id}</span> · {step.label}</span>
                    ) : (
                      <Badge variant="secondary">Idle — cycle complete</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{waiting.length ? waiting.map((r) => ROLES[r].short).join(" + ") : "—"}</TableCell>
                  <TableCell>{step && canAct(state, c, actor) ? <Badge>Yes, as {ACTOR_LABELS[actor]}</Badge> : <span className="text-xs text-muted-foreground">—</span>}</TableCell>
                  <TableCell>{c.version > 0 ? `V${c.version}` : "—"}</TableCell>
                  <TableCell className="text-xs">
                    {d ? (
                      d.received ? <span className="text-emerald-700">Received</span> : d.escalation ? <span className="font-semibold text-red-700">Escalated</span> : <span>Due {formatDay(d.dueDay)}</span>
                    ) : "—"}
                  </TableCell>
                  <TableCell>
                    <Link href={`/governance/${f.id}`} onClick={() => { if (!(step && canAct(state, c, actor))) { const who = step ? ACTIVE_ACTORS.find((a) => canAct(state, c, a)) : undefined; if (who) setActor(who); } }} className="flex items-center gap-1 text-sm font-medium text-navy-600 hover:text-navy-800">
                      Open task <ArrowRight className="size-3.5" />
                    </Link>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      <p className="text-xs text-muted-foreground">Step ids refer to the SME chart ({Object.keys(STEP_MAP).length} steps across three phases).</p>
    </div>
  );
}
