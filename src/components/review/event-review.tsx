"use client";

import { useState, type ReactNode } from "react";
import { CalendarClock, ChevronDown, Gauge } from "lucide-react";
import { cn } from "@/lib/utils";
import { assumptionEvents, batchEvents, replayTable, type AssumptionChange, type ReviewAuditEntry } from "@/lib/review-data";
import { Avatar, ValueChange, cellText } from "./change-timeline";

type Props = {
  name: string;
  /** Forecast event type, e.g. Label expansion or Competitive entry. */
  type?: string;
  /** Position among the events, so each one reads as its own item. */
  index: number;
  total: number;
  year: AssumptionChange;
  impact: AssumptionChange;
  audit: ReviewAuditEntry[];
  /** The event was added in this version: it is shown as new and cannot have modifications. */
  isNew: boolean;
  defaultOpen?: boolean;
  forceOpen?: boolean;
  /** Renders one of the event's parameters (its values and edit history) inside the card. */
  render: (change: AssumptionChange) => ReactNode;
};

function Field({ icon, label, change, audit }: { icon: ReactNode; label: string; change: AssumptionChange; audit: ReviewAuditEntry[] }) {
  const cell = replayTable(change, audit)[0]?.cells[0];
  const changed = !!cell && cell.edits > 0;
  return <div className={cn("rounded-lg border px-3 py-2", changed ? "border-[var(--review-warm-line)] bg-[var(--review-warm)]" : "bg-card")}>
    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{icon}{label}</p>
    <div className="mt-1.5 min-h-8">
      {changed ? <ValueChange labelled before={cell.base} after={cell.current} unit={change.unit} />
        : <p className="tabular-nums"><span className="text-base font-bold text-[var(--review-ink)]">{cell ? cellText(cell.current, change.unit) : ""}</span><span className="ml-2 text-sm text-muted-foreground">unchanged</span></p>}
    </div>
  </div>;
}

/** One market event with its year and volume impact side by side, instead of two separate parameters. */
export function EventCard({ name, type, index, total, year, impact, audit, isNew, defaultOpen, forceOpen, render }: Props) {
  const [open, setOpen] = useState(!!defaultOpen);
  const expanded = open || !!forceOpen;
  const events = [...assumptionEvents(audit, year.id), ...assumptionEvents(audit, impact.id)];
  const editors = [...new Set(events.map((event) => event.by))];
  const editCount = batchEvents(assumptionEvents(audit, year.id)).length + batchEvents(assumptionEvents(audit, impact.id)).length;
  const id = `event-${year.id}`;
  return <article id={id} className={cn("overflow-hidden rounded-xl border border-l-4 bg-card shadow-sm", isNew ? "border-l-emerald-600" : "border-l-[var(--review-blue)]")}>
    <button aria-expanded={expanded} aria-controls={`${id}-body`} onClick={() => setOpen(!expanded)} className={cn("w-full px-4 py-4 text-left hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--review-blue)]", expanded && "bg-muted/40")}>
      <span className="flex flex-wrap items-center gap-3">
        <span className="flex min-w-0 flex-1 basis-64 flex-wrap items-center gap-2"><span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Event {index} of {total}</span><span className="text-base font-bold text-[var(--review-ink)]">{name}</span>
          {type && <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground">{type}</span>}
          {isNew && <span className="rounded border border-emerald-300 bg-emerald-100 px-1.5 py-0.5 text-xs font-bold text-emerald-900">New event</span>}</span>
        <span className="flex items-center gap-3">
          {events.length > 0 ? <span className="flex items-center gap-2"><span className="flex -space-x-2">{editors.slice(0, 3).map((who) => <Avatar key={who} name={who} className="size-7 text-[10px] ring-2 ring-card" />)}</span><span className="text-sm text-muted-foreground">{editCount} {editCount === 1 ? "edit" : "edits"}</span></span>
            : <span className="text-sm text-muted-foreground">{isNew ? "Added in this version" : "No changes"}</span>}
          <ChevronDown aria-hidden="true" className={cn("size-5 shrink-0 text-[var(--review-blue)] transition-transform", expanded && "rotate-180")} />
        </span>
      </span>
      <span className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field icon={<CalendarClock aria-hidden="true" className="size-3.5" />} label="Year" change={year} audit={audit} />
        <Field icon={<Gauge aria-hidden="true" className="size-3.5" />} label="Volume impact" change={impact} audit={audit} />
      </span>
    </button>
    {expanded && <div id={`${id}-body`} className="divide-y border-t bg-muted/20">
      {[["Year", year], ["Volume impact", impact]].map(([label, change]) => <div key={(change as AssumptionChange).id} className="pl-3 sm:pl-5">
        <p className="px-4 pt-4 text-xs font-bold uppercase tracking-wide text-[var(--review-blue)]">{label as string}</p>
        {render(change as AssumptionChange)}
      </div>)}
    </div>}
  </article>;
}
