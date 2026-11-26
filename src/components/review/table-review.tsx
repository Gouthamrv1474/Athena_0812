"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, ChevronDown, History, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatClock, formatDay } from "@/lib/display";
import { editStatuses, periodRange, replayTable, tableEdits, type TableDef, type ValueEdit } from "@/lib/review-model";
import { ItemDecision, StatusPill, type DecisionHandlers } from "./decision";

const show = (value: string) => value === "" ? "–" : value;
const PALETTE = ["bg-indigo-100 text-indigo-900 ring-indigo-300", "bg-teal-100 text-teal-900 ring-teal-300", "bg-rose-100 text-rose-900 ring-rose-300", "bg-amber-100 text-amber-900 ring-amber-300", "bg-sky-100 text-sky-900 ring-sky-300"];
const initials = (name: string) => name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
const tone = (name: string) => PALETTE[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % PALETTE.length];

/** Circle with the editor's initials: the same person always has the same colour. */
export function Avatar({ name, className }: { name: string; className?: string }) {
  return <span title={name} aria-label={name} className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ring-2", tone(name), className)}>{initials(name)}</span>;
}

type TrailData = { key: string; rowLabel: string; periods: string[]; edits: ValueEdit[] };
/** One audit trail per row and exact set of periods: edits to Jan–Mar and edits to Mar–Apr are separate trails. */
function buildTrails(events: ValueEdit[]): TrailData[] {
  const trails = new Map<string, TrailData>();
  for (const edit of events) {
    const periods = edit.cells.map((cell) => cell.period);
    const key = `${edit.rowId}|${periods.join(",")}`;
    const trail = trails.get(key) ?? { key, rowLabel: edit.rowLabel, periods, edits: [] };
    trail.edits.push(edit); trails.set(key, trail);
  }
  return [...trails.values()];
}

function Trail({ trail, columns, statuses, defaultOpen }: { trail: TrailData; columns: string[]; statuses: ReturnType<typeof editStatuses>; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const range = periodRange(trail.periods, columns);
  const people = [...new Set(trail.edits.map((edit) => edit.by))];
  const first = trail.edits[0].cells[0].before;
  const path = [first, ...trail.edits.map((edit) => edit.cells.at(-1)!.after)];
  const latest = trail.edits.at(-1)!;
  const latestCurrent = statuses.get(latest.id)?.status === "current";
  return <div className="overflow-hidden rounded-xl border-2 border-[var(--review-line)]">
    <button aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 bg-[var(--review-pale)] px-4 py-3 text-left hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--review-blue)]">
      <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-amber-500 text-sm font-bold text-white">{trail.edits.length}</span>
      <span className="text-base font-bold text-[var(--review-ink)]">{trail.rowLabel}</span>
      <span className="rounded-md bg-white px-2 py-1 text-sm font-semibold text-slate-800 ring-1 ring-[var(--review-line)]">{range}</span>
      <span className="flex flex-wrap items-center gap-1.5" aria-label="Values in order">{path.map((value, index) => <span key={index} className="flex items-center gap-1.5">
        {index > 0 && <ArrowRight aria-hidden="true" className="size-4 text-[var(--review-blue)]" strokeWidth={2.5} />}
        <span className={cn("rounded-md border px-2 py-0.5 text-sm tabular-nums", index === path.length - 1 ? (latestCurrent ? "border-[var(--review-teal)] bg-[var(--review-teal)] font-bold text-white" : "border-slate-400 bg-slate-200 font-bold") : "bg-card text-muted-foreground")}>{show(value)}</span></span>)}</span>
      <span className="ml-auto flex items-center gap-2"><span className="flex -space-x-2">{people.slice(0, 4).map((name) => <Avatar key={name} name={name} className="size-7 text-[11px] ring-card" />)}</span>
        <ChevronDown aria-hidden="true" className={cn("size-5 text-[var(--review-blue)] transition-transform", open && "rotate-180")} /></span>
    </button>
    {open && <ol className="relative px-4 py-4">{trail.edits.map((edit, index) => {
      const info = statuses.get(edit.id)!;
      const before = edit.cells[0], after = edit.cells.at(-1)!;
      const uniform = edit.cells.every((cell) => cell.before === before.before);
      const current = info.status === "current";
      return <li key={edit.id} className="relative flex gap-4 pb-5 last:pb-0">
        {index < trail.edits.length - 1 && <span aria-hidden="true" className="absolute left-[15px] top-9 bottom-0 w-0.5 bg-border" />}
        <span aria-hidden="true" className={cn("z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold", current ? "border-[var(--review-teal)] bg-[var(--review-teal)] text-white" : "border-border bg-card text-muted-foreground")}>{index + 1}</span>
        <div className={cn("min-w-0 flex-1 rounded-lg border p-3", current ? "border-[var(--review-teal)] bg-[var(--review-teal-soft)]/40" : "bg-card")}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Avatar name={edit.by} className="size-7 text-[11px]" /><span className="text-base font-bold">{edit.by}</span><span className="text-sm text-muted-foreground">{formatDay(edit.at)} · {formatClock(edit.at)} IST</span>
            <span className={cn("ml-auto inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold", current ? "bg-[var(--review-teal)] text-white" : info.status === "superseded" ? "bg-muted text-muted-foreground" : "bg-amber-100 text-amber-900")}>
              {current ? <CheckCircle2 aria-hidden="true" className="size-3.5" /> : <History aria-hidden="true" className="size-3.5" />}
              {current ? (trail.edits.length === 1 ? "Current value" : "Latest · current value") : info.status === "superseded" ? "Superseded by a later edit" : "Partly superseded"}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="rounded-md border bg-card px-2.5 py-1 text-base text-muted-foreground line-through">{uniform ? show(before.before) : "previous values"}</span>
            <ArrowRight aria-hidden="true" className="size-4 text-[var(--review-blue)]" strokeWidth={2.5} /><span className="sr-only">changed to</span>
            <span className={cn("rounded-md px-2.5 py-1 text-base font-bold", current ? "bg-[var(--review-teal)] text-white" : "bg-slate-200 text-slate-900")}>{show(after.after)}</span>
          </div>
          {info.status === "partly-superseded" && <p className="mt-2 text-sm text-amber-900">A later edit to another period range replaced {periodRange(info.replaced, columns)}. The other periods still hold this value.</p>}
          {info.status === "superseded" && info.replaced.length > 0 && index === trail.edits.length - 1 && <p className="mt-2 text-sm text-muted-foreground">A later edit to another period range replaced these periods.</p>}
          <p className="mt-3 border-l-4 border-[var(--review-line)] pl-3 text-base italic">{edit.reason}</p>
        </div>
      </li>;
    })}</ol>}
  </div>;
}

/**
 * One input table of a Forecast Workspace page: every period and row, the current working values (edited cells marked with the loaded value),
 * and every edit to it directly beneath, oldest first. The latest edit is the current value; earlier edits stay and are marked superseded.
 */
export function TableReview({ table, edits, baseRowIds, handlers, forceOpen, defaultOpen }: { table: TableDef; edits: ValueEdit[]; baseRowIds: string[]; handlers: DecisionHandlers; forceOpen?: boolean; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(!!defaultOpen);
  const rows = replayTable(table, edits, baseRowIds);
  const events = tableEdits(edits, table.id);
  const statuses = editStatuses(edits, table.id);
  const people = [...new Set(events.map((edit) => edit.by))];
  const trails = buildTrails(events);
  const changedCells = rows.reduce((total, row) => total + row.cells.filter((cell) => cell.edits > 0 && cell.current !== cell.base).length, 0);
  const expanded = open || !!forceOpen;
  const bodyId = `table-${table.id}-body`;
  const isNewTable = baseRowIds.length === 0;
  return <article id={`table-${table.id}`} className={cn(events.length > 0 && "border-l-4 border-l-amber-400")}>
    <button aria-expanded={expanded} aria-controls={bodyId} onClick={() => setOpen(!expanded)} className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 text-left hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--review-blue)]">
      <span className="min-w-0 flex-1 basis-64">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-lg font-bold text-[var(--review-ink)]">{table.title}</span>
          {isNewTable && <span className="rounded-full bg-[var(--review-teal-soft)] px-2 py-0.5 text-xs font-semibold text-[var(--review-teal)]">New in this version</span>}
        </span>
        <span className="mt-1 block text-sm text-muted-foreground">{table.rows.length} {table.rows.length === 1 ? "row" : "rows"} · {table.columns.length} {table.columnNoun ?? "periods"}</span>
      </span>
      {events.length > 0 ? <span className="flex items-center gap-3">
        <span className="flex -space-x-2">{people.slice(0, 4).map((name) => <Avatar key={name} name={name} className="ring-card" />)}</span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-sm font-bold text-amber-900"><Pencil aria-hidden="true" className="size-3.5" />{events.length} {events.length === 1 ? "edit" : "edits"} · {changedCells} {changedCells === 1 ? "cell" : "cells"} changed</span>
      </span> : <span className="rounded-full bg-muted px-3 py-1 text-sm font-medium text-muted-foreground">No edits</span>}
      <StatusPill decision={handlers.decisions[table.id]} submitted={handlers.submitted && events.length > 0} />
      <ChevronDown aria-hidden="true" className={cn("size-5 shrink-0 text-[var(--review-blue)] transition-transform", expanded && "rotate-180")} />
    </button>
    {expanded && <div id={bodyId} className="space-y-7 px-4 pb-6 pt-1">
      {table.note && <p className="text-sm text-muted-foreground">{table.note}</p>}
      <section aria-label={`${table.title}: current values`}>
        <h4 className="text-base font-bold text-[var(--review-ink)]">Current working values</h4>
        <div className="mt-2 overflow-x-auto rounded-lg border" tabIndex={0} role="region" aria-label={`${table.title} values, scrollable`}>
          <table className="w-full min-w-max border-collapse text-sm tabular-nums">
            <caption className="sr-only">{table.title}: current working values by {table.columnNoun ? "event" : "period"}. Edited values are highlighted.</caption>
            <thead><tr className="bg-[var(--review-pale)]">
              <th scope="col" className="sticky left-0 z-10 min-w-48 bg-[var(--review-pale)] px-3 py-2.5 text-left font-bold">{table.rowHeader ?? "Categories"}</th>
              {table.columns.map((column) => <th key={column} scope="col" className="min-w-24 px-3 py-2.5 text-right font-bold whitespace-nowrap">{column}{table.newColumns?.includes(column) && <span className="ml-1.5 rounded-full bg-[var(--review-teal-soft)] px-1.5 py-0.5 text-xs font-semibold text-[var(--review-teal)]">New</span>}</th>)}
            </tr></thead>
            <tbody>{rows.map((row) => {
              const rowEdited = row.cells.some((cell) => cell.edits > 0);
              return <tr key={row.id} className="border-t">
                <th scope="row" className="sticky left-0 z-10 bg-card px-3 py-2.5 text-left font-semibold">
                  <span className="flex items-center gap-2">{rowEdited ? <span title="This row has edits" aria-label="This row has edits" className="size-2.5 shrink-0 rounded-full bg-amber-500" /> : <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full border border-border" />}{row.label}
                    {row.isNew && !isNewTable && <span className="rounded-full bg-[var(--review-teal-soft)] px-1.5 py-0.5 text-xs font-semibold text-[var(--review-teal)]">New</span>}</span>
                </th>
                {row.cells.map((cell, i) => <td key={i} title={cell.edits ? `Edited ${cell.edits}×. Latest: ${cell.lastBy}. Loaded value: ${show(cell.base)}` : undefined}
                  className={cn("px-3 py-2.5 text-right align-top whitespace-nowrap", cell.edits ? "border-l-2 border-l-amber-400 bg-amber-50" : "text-muted-foreground")}>
                  {cell.edits ? <><span className="text-base font-bold text-[var(--review-ink)]">{show(cell.current)}</span><span className="block text-xs text-muted-foreground">was <span className="line-through">{show(cell.base)}</span></span></> : show(cell.current)}
                </td>)}
              </tr>;
            })}</tbody>
          </table>
        </div>
        <ul className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground">
          <li className="flex items-center gap-2"><span aria-hidden="true" className="h-4 w-3 rounded-sm border-l-2 border-l-amber-400 bg-amber-50" />Edited cell: latest value, with the value it was loaded with</li>
          <li className="flex items-center gap-2"><span aria-hidden="true" className="size-2.5 rounded-full bg-amber-500" />Row has edits</li>
        </ul>
      </section>

      <section aria-label={`${table.title}: edit history`}>
        <h4 className="flex items-center gap-2 text-base font-bold text-[var(--review-ink)]"><History aria-hidden="true" className="size-4 text-[var(--review-blue)]" />Edit history <span className="text-sm font-normal text-muted-foreground">· {events.length} {events.length === 1 ? "edit" : "edits"}, oldest first</span></h4>
        {!events.length ? <p className="mt-2 text-sm text-muted-foreground">No edits recorded for this table.</p> : <div className="mt-3 space-y-3">{trails.map((trail) => <Trail key={trail.key} trail={trail} columns={table.columns} statuses={statuses} defaultOpen={!!defaultOpen} />)}</div>}
      </section>
      {events.length > 0 && <div className="border-t pt-4"><ItemDecision id={table.id} label={table.title} handlers={handlers} /></div>}
    </div>}
  </article>;
}

/** History of edits to a table that is not part of the selected configuration (its history is kept, the table itself is not shown as active). */
export function InactiveTableHistory({ title, edits, tableId }: { title: string; edits: ValueEdit[]; tableId: string }) {
  const events = tableEdits(edits, tableId);
  return <li className="rounded-lg border p-3 text-sm"><span className="font-bold">{title}</span> <span className="text-muted-foreground">· not part of the selected configuration · {events.length} {events.length === 1 ? "edit" : "edits"} kept in the history</span></li>;
}
