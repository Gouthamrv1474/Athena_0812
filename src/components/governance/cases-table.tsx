"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FORECASTS } from "@/lib/forecast-data";
import { PHASES, ROLES, STEP_MAP } from "@/lib/governance/flow";
import { archetypeLabel } from "@/lib/governance/archetypes";
import { formatDay, stepOf, waitingOn } from "@/lib/governance/engine";
import { useGovernance } from "./governance-store";
import { DemoClock } from "./journey-panels";

export function CasesTable() {
  const { state } = useGovernance();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-3xl text-sm text-muted-foreground">
          Every forecast moves through the same skeleton, one cycle at a time. Open a forecast to work its journey as the role you are acting as.
        </p>
        <DemoClock />
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Forecast</TableHead>
              <TableHead>Archetype</TableHead>
              <TableHead>Lifecycle</TableHead>
              <TableHead>Current step</TableHead>
              <TableHead>Waiting on</TableHead>
              <TableHead>Source of Truth</TableHead>
              <TableHead>Country deadline</TableHead>
              <TableHead />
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
                  <TableCell>{archetypeLabel(c.archetype)}</TableCell>
                  <TableCell>{PHASES[c.lifecycle].short}</TableCell>
                  <TableCell>
                    {step ? (
                      <span><span className="font-semibold">{step.id}</span> · {step.label}</span>
                    ) : (
                      <Badge variant="secondary">Idle — cycle complete</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{waiting.length ? waiting.map((r) => ROLES[r].short).join(" + ") : "—"}</TableCell>
                  <TableCell>{c.version > 0 ? `V${c.version}` : "—"}</TableCell>
                  <TableCell className="text-xs">
                    {d ? (
                      d.received ? <span className="text-emerald-700">Received</span> : d.escalation ? <span className="font-semibold text-red-700">Escalated</span> : <span>Due {formatDay(d.dueDay)}</span>
                    ) : "—"}
                  </TableCell>
                  <TableCell>
                    <Link href={`/governance/${f.id}`} className="flex items-center gap-1 text-sm font-medium text-navy-600 hover:text-navy-800">
                      Open journey <ArrowRight className="size-3.5" />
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
