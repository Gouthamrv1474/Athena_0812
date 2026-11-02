"use client";

import * as React from "react";
import Link from "next/link";
import { Check, ChevronDown, ChevronRight, Inbox } from "lucide-react";
import { useGovernance } from "../governance-store";
import { ACTOR_LABELS, canAct, tasksFor, waitingOn, type GovCase } from "@/lib/governance/engine";
import { PHASES, PHASE_ORDER, ROLES, stepsOf, type PhaseId } from "@/lib/governance/flow";
import { HIDDEN_FROM_PROGRESS, doneSteps, holderOf } from "@/lib/governance/progress";
import { getForecast } from "@/lib/forecast-data";
import { cn } from "@/lib/utils";

/** Vertical timeline of every step in the flow, grouped by phase, with who holds each one. */
export function StepRail({ c, selected, onSelect }: { c: GovCase; selected: string | null; onSelect: (id: string | null) => void }) {
  const { state, actor } = useGovernance();
  const done = doneSteps(c);
  const [open, setOpen] = React.useState<Record<string, boolean>>({});
  const isOpen = (p: PhaseId) => open[p] ?? p === c.phase;
  const turn = c.stepId ? canAct(state, c, actor) : false;
  const waiting = waitingOn(state, c).map((r) => ROLES[r].short).join(" + ");

  return (
    <nav aria-label="Workflow steps" className="space-y-3">
      {PHASE_ORDER.map((p) => {
        const steps = stepsOf(p).filter((s) => !HIDDEN_FROM_PROGRESS.has(s.id) && s.kind !== "optional");
        const current = c.phase === p;
        return (
          <div key={p}>
            <button type="button" onClick={() => setOpen({ ...open, [p]: !isOpen(p) })} className="flex w-full items-center gap-1.5 px-1 py-1 text-left text-[11px] font-semibold uppercase tracking-wider text-navy-200 hover:text-white">
              {isOpen(p) ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
              {PHASES[p].short}
              {current && c.stepId && <span className="ml-auto size-1.5 rounded-full bg-gold-400" />}
            </button>
            {isOpen(p) && (
              <ol className="mt-1 space-y-0.5 border-l border-white/15 pl-3">
                {steps.map((s) => {
                  const isCurrent = current && c.stepId === s.id;
                  const isDone = current && done.has(s.id);
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => onSelect(isCurrent ? null : s.id)}
                        aria-current={isCurrent ? "step" : undefined}
                        className={cn(
                          "group flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors",
                          isCurrent ? "bg-white/12 text-white ring-1 ring-gold-400/60" : "text-navy-100 hover:bg-white/8",
                          selected === s.id && !isCurrent && "bg-white/8",
                        )}
                      >
                        <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border" style={{ borderColor: ROLES[s.role].color, backgroundColor: isDone ? ROLES[s.role].color : "transparent" }}>
                          {isDone ? <Check className="size-2.5 text-white" /> : isCurrent ? <span className="size-1.5 rounded-full bg-gold-300" /> : null}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate"><b className="font-semibold">{s.id === "A10" ? "A10/11" : s.id}</b> {s.label}</span>
                          {(isCurrent || isDone) && <span className="block truncate text-[10px] text-navy-300">{isCurrent ? (turn ? "Your turn" : `Waiting on ${waiting}`) : holderOf(c, s.id)}</span>}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        );
      })}
    </nav>
  );
}

/** The acting role's tasks across all forecasts. */
export function QueueList({ currentId }: { currentId: string }) {
  const { state, actor } = useGovernance();
  const tasks = tasksFor(state, actor).filter((t) => t.tone === "action");
  return (
    <div className="space-y-1.5">
      <p className="flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-navy-200"><Inbox className="size-3.5" /> Your queue · {ACTOR_LABELS[actor]}</p>
      {tasks.length === 0 ? (
        <p className="px-1 text-xs text-navy-300">Nothing waiting on you.</p>
      ) : (
        <ul className="space-y-0.5">
          {tasks.map((t, i) => (
            <li key={`${t.forecastId}-${t.stepId}-${i}`}>
              <Link href={`/governance/${t.forecastId}`} className={cn("block rounded-md px-2 py-1.5 text-xs hover:bg-white/8", t.forecastId === currentId ? "bg-white/8 text-white" : "text-navy-100")}>
                <span className="block truncate font-medium">{getForecast(t.forecastId)?.product}</span>
                <span className="block truncate text-[10px] text-navy-300">{t.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
