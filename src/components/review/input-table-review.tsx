"use client";

import { useState } from "react";
import { ArrowRight, Check, ChevronDown, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatClock, formatDay } from "@/lib/display";
import {
  assumptionEvents, batchEvents, decisionParts, partDecisionKey, editGroups, groupSegments, periodLabel, periodPhase, replayTable, LAST_ACTUAL_PERIOD,
  type AssumptionChange, type ReviewAuditEntry, type ReviewContribution, type ReviewDecision, type TableRowView,
} from "@/lib/review-data";
import { ReviewActions, decisionLabel } from "./review-actions";
import { Avatar, ValueChange, cellText, marketsLabel } from "./change-timeline";

export { cellText };

type Props = {
  change: AssumptionChange;
  /** The Forecast section this parameter belongs to, e.g. Baseline market. */
  group: string;
  audit: ReviewAuditEntry[];
  /** Markets that were added to the forecast during this update. */
  newMarkets: string[];
  /** "All markets" or one market. */
  market: string;
  submitted: boolean;
  decision?: ReviewDecision;
  contributions: ReviewContribution[];
  locked: boolean;
  canDecide: boolean;
  forceOpen?: boolean;
  defaultOpen?: boolean;
  /** Show only the body (used inside an event card, which provides the header). */
  bare?: boolean;
  /** All Approver decisions in the version, which include one per market and period of a parameter. */
  decisions: Record<string, ReviewDecision>;
  onDecision: (status: ReviewDecision["status"], reason: string) => boolean | undefined;
  onPartDecision: (partKey: string, status: ReviewDecision["status"], reason: string) => boolean | undefined;
  onContribute: (reason: string) => boolean | undefined;
};

const unitName = (change: AssumptionChange) => change.unit === "text" || change.unit === "date" ? "" : change.unit;

/** Colour for the workflow status of one parameter. */
function statusTone(label: string) {
  if (label === "Approved") return "bg-emerald-100 text-emerald-900";
  if (label === "Rejected") return "bg-red-100 text-red-900";
  if (label === "Awaiting Approver decision") return "bg-indigo-100 text-indigo-900";
  return "bg-slate-100 text-slate-700";
}

/** Neighbouring periods that went from the same value to the same value are one change, e.g. 2027–2031: 20% → 24%. */
function changeRanges(rows: TableRowView[]) {
  const out: { country: string; from: number; to: number; base: number | string; current: number | string; edits: number }[] = [];
  for (const row of rows) {
    let open: (typeof out)[number] | null = null;
    for (const cell of row.cells) {
      if (cell.edits === 0) { open = null; continue; }
      if (open && open.base === cell.base && open.current === cell.current && open.to === cell.year - 1) { open.to = cell.year; open.edits = Math.max(open.edits, cell.edits); }
      else { open = { country: row.country, from: cell.year, to: cell.year, base: cell.base, current: cell.current, edits: cell.edits }; out.push(open); }
    }
  }
  return out;
}

/** Approve or reject one market and stretch of periods of a parameter. */
function PartDecision({ label, decision, submitted, canAct, onDecision }: { label: string; decision?: ReviewDecision; submitted: boolean; canAct: boolean; onDecision: (status: ReviewDecision["status"], reason: string) => boolean | undefined }) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const status = decisionLabel(decision, submitted);
  return <div className="space-y-3 border-t bg-card px-3 py-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="flex flex-wrap items-center gap-2"><span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", statusTone(status))}>{status}</span>
        {decision && <span className="text-sm text-muted-foreground">{decision.by}{decision.reason ? ` · ${decision.reason}` : ""}</span>}</span>
      {canAct && !decision && <span className="flex gap-2"><Button variant="outline" onClick={() => { setRejecting(true); setReason(""); }}><Undo2 /> Reject</Button><Button onClick={() => onDecision("Accepted", "")}><Check /> Approve</Button></span>}
    </div>
    {rejecting && canAct && !decision && <form className="space-y-3 rounded-lg border border-[var(--review-line)] bg-[var(--review-pale)] p-4" onSubmit={(event) => { event.preventDefault(); if (onDecision("Sent back", reason)) { setRejecting(false); setReason(""); } }}>
      <label className="block text-sm font-bold">Why is “{label}” rejected?
        <textarea autoFocus required maxLength={1000} rows={3} value={reason} onChange={(event) => setReason(event.target.value)} className="mt-2 w-full rounded-lg border bg-card p-3 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-[var(--review-blue)]" placeholder="Explain what needs attention, and why" /></label>
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setRejecting(false)}>Cancel</Button><Button type="submit" disabled={!reason.trim()}>Record rejection</Button></div>
    </form>}
  </div>;
}

export function InputTableReview({ change, group, audit, newMarkets, market, submitted, decision, decisions, contributions, locked, canDecide, forceOpen, defaultOpen, bare, onDecision, onPartDecision, onContribute }: Props) {
  const [open, setOpen] = useState(!!defaultOpen);
  const [allMarkets, setAllMarkets] = useState(false);
  // Boxes (one per market and stretch of periods) start collapsed, or open after "Expand all"; these are the ones the reader has flipped.
  const [flippedBoxes, setFlippedBoxes] = useState<string[]>([]);
  // Boxes whose earlier edits are shown; by default only the final value and its rationale are.
  const [historyKeys, setHistoryKeys] = useState<string[]>([]);
  const everyRow = replayTable(change, audit, newMarkets).filter((row) => market === "All markets" || row.country === market);
  const changedRows = everyRow.filter((row) => row.cells.some((cell) => cell.edits > 0));
  const rows = allMarkets || !changedRows.length ? everyRow : changedRows;
  const allEvents = assumptionEvents(audit, change.id);
  const editors = [...new Set(allEvents.map((event) => event.by))];
  const editCount = batchEvents(allEvents).length;
  const expanded = bare || open || !!forceOpen;
  const columns = rows[0]?.cells ?? [];
  const ranges = changeRanges(everyRow);
  const groups = editGroups(audit, change.id, change.scalar);
  const fresh = new Set(newMarkets);
  const parts = decisionParts(audit, change);
  const id = `table-${change.id}`;
  const rangeText = (from: number, to: number) => change.scalar ? "" : from === to ? String(from) : `${from}–${to}`;

  return <article id={id}>
    {!bare && <button aria-expanded={expanded} aria-controls={`${id}-body`} onClick={() => setOpen(!expanded)} className={cn("flex w-full flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 text-left hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--review-blue)]", expanded && "bg-muted/40")}>
      <span className="min-w-0 flex-1 basis-72">
        <span className="flex flex-wrap items-center gap-2"><span className="text-base font-bold text-[var(--review-ink)]">{change.label}</span>{unitName(change) && <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground">{unitName(change)}</span>}</span>
        {ranges.length > 0
          ? <span className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">{ranges.slice(0, 3).map((range) => <span key={`${range.country}${range.from}`} className="flex items-center gap-2 text-sm"><span className="font-medium text-[var(--review-text)]">{range.country}{change.scalar ? "" : ` ${rangeText(range.from, range.to)}`}</span>{fresh.has(range.country) ? <span className="flex items-center gap-1.5 rounded-lg border border-[var(--review-teal)]/40 bg-[var(--review-teal-soft)] px-2.5 py-1 tabular-nums"><span className="text-xs font-semibold text-[var(--review-teal)]">New market</span><span className="font-bold text-[var(--review-ink)]">{cellText(range.current, change.unit)}</span></span> : <ValueChange before={range.base} after={range.current} unit={change.unit} />}</span>)}{ranges.length > 3 && <span className="text-sm text-muted-foreground">+{ranges.length - 3} more</span>}</span>
          : <span className="mt-1 block text-sm text-muted-foreground">No changes in this version</span>}
      </span>
      <span className="flex items-center gap-3">
        {allEvents.length > 0 && <span className="flex items-center gap-2"><span className="flex -space-x-2">{editors.slice(0, 3).map((name) => <Avatar key={name} name={name} className="size-7 text-[10px] ring-2 ring-card" />)}</span><span className="text-sm text-muted-foreground">{editCount} {editCount === 1 ? "edit" : "edits"}</span></span>}
        <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", statusTone(decisionLabel(decision, submitted)))}>{decisionLabel(decision, submitted)}</span>
        <ChevronDown aria-hidden="true" className={cn("size-5 shrink-0 text-[var(--review-blue)] transition-transform", expanded && "rotate-180")} />
      </span>
    </button>}
    {expanded && <div id={`${id}-body`} className="space-y-6 px-4 pb-5 pt-3">
      <section aria-label={`${group}: ${change.label}, current values`}>
        <h4 className="flex items-center gap-2 text-sm font-bold text-[var(--review-ink)]"><span className="flex size-5 items-center justify-center rounded-full bg-[var(--review-ink)] text-xs text-white">1</span>Current values{change.scalar ? "" : " by market and period"}</h4>
        <div className="mt-2 overflow-x-auto rounded-lg border" tabIndex={0} role="region" aria-label={`${change.label} values, scrollable`}>
          <table className="w-full min-w-max border-collapse text-sm tabular-nums">
            <caption className="sr-only">{change.label}: current working values by market{change.scalar ? "" : " and period"}. Changed values are highlighted.</caption>
            <thead>
              <tr className="bg-[var(--review-pale)]">
                <th scope="col" className="sticky left-0 z-10 min-w-40 bg-[var(--review-pale)] px-3 py-2 text-left font-bold">Market</th>
                {columns.map((cell) => <th key={cell.year} scope="col" className={cn("px-3 py-2 text-right font-bold", cell.year === LAST_ACTUAL_PERIOD + 1 && "border-l-2 border-[var(--review-line)]")}>
                  {change.scalar ? "Current value" : cell.year}
                  {!change.scalar && <span className="block text-xs font-normal text-muted-foreground">{periodPhase(cell.year)}</span>}
                </th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => <tr key={row.country} className="border-t">
                <th scope="row" className="sticky left-0 z-10 bg-card px-3 py-2 text-left font-medium">{row.country}{row.isNew && <span className="ml-2 rounded bg-[var(--review-teal-soft)] px-1.5 py-0.5 text-xs font-medium text-[var(--review-teal)]">New market</span>}</th>
                {row.cells.map((cell) => <td key={cell.year} className={cn("px-3 py-2 text-right align-top", cell.year === LAST_ACTUAL_PERIOD + 1 && "border-l-2 border-[var(--review-line)]", cell.edits > 0 ? (row.isNew ? "bg-[var(--review-teal-soft)]" : "bg-[var(--review-warm)]") : "text-muted-foreground")}
                  title={cell.edits > 0 ? (row.isNew ? `New market. Latest: ${cell.lastBy}.` : `Changed ${cell.edits}×. Latest: ${cell.lastBy}. Loaded value: ${cellText(cell.base, change.unit)}`) : undefined}>
                  {cell.edits > 0 && row.isNew ? <span className="font-bold text-[var(--review-ink)]">{cellText(cell.current, change.unit)}</span> : cell.edits > 0 ? <><span className="font-bold text-[var(--review-ink)]">{cellText(cell.current, change.unit)}</span><span className="block text-xs text-muted-foreground">was {cellText(cell.base, change.unit)}</span></> : <span>{cellText(cell.current, change.unit)}</span>}
                </td>)}
              </tr>)}
            </tbody>
          </table>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          <span className="flex items-center gap-2"><span aria-hidden="true" className="size-3 rounded-sm border bg-[var(--review-warm)]" />Changed from the parent version (latest value, with the value it started from)</span>
          {everyRow.some((row) => row.isNew) && <span className="flex items-center gap-2"><span aria-hidden="true" className="size-3 rounded-sm border bg-[var(--review-teal-soft)]" />New market: not in the parent version, so there is nothing to compare with</span>}
          {changedRows.length > 0 && everyRow.length > changedRows.length && <button className="font-medium text-[var(--review-blue)] underline" onClick={() => setAllMarkets(!allMarkets)}>{allMarkets ? "Show only changed markets" : `Show all ${everyRow.length} markets`}</button>}
        </div>
      </section>

      <section aria-label="How it changed">
        <h4 className="flex items-center gap-2 text-sm font-bold text-[var(--review-ink)]"><span className="flex size-5 items-center justify-center rounded-full bg-[var(--review-ink)] text-xs text-white">2</span>How it changed <span className="font-normal text-muted-foreground">· {editCount} {editCount === 1 ? "edit" : "edits"}, grouped by market and period</span></h4>
        {!groups.length ? <p className="mt-2 text-sm text-muted-foreground">No edits recorded for this parameter.</p> : <div className="mt-3 space-y-4">{groups.flatMap((group) => groupSegments(group, change.scalar).map((segment) => ({ group, segment }))).map(({ group, segment }) => {
          // One box per market and stretch of periods, each with its own 1, 2, 3 sequence. An edit that covered several stretches appears in each.
          const isNew = group.countries.every((country) => fresh.has(country));
          const rows = segment.edits.map((position) => group.edits[position - 1]);
          const last = rows.length - 1;
          const boxKey = `${group.key}:${segment.label}`;
          // Boxes start open, showing the final value and its rationale; the reader can fold one away.
          const boxClosed = flippedBoxes.includes(boxKey);
          const historyOpen = historyKeys.includes(boxKey);
          const where = marketsLabel(group.countries, true);
          return <div key={`${group.key}:${segment.label}`} className="overflow-hidden rounded-xl border">
            <button aria-expanded={!boxClosed} onClick={() => setFlippedBoxes(flippedBoxes.includes(boxKey) ? flippedBoxes.filter((key) => key !== boxKey) : [...flippedBoxes, boxKey])} className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 bg-[var(--review-pale)] px-3 py-2.5 text-left hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--review-blue)]">
              <span title={group.countries.join(", ")} className="text-sm font-bold text-[var(--review-ink)]">{where}{segment.label ? ` · ${segment.label}` : ""}</span>
              {isNew && <span className="rounded bg-[var(--review-teal-soft)] px-1.5 py-0.5 text-xs font-medium text-[var(--review-teal)]">New market</span>}
              <span className="text-xs text-muted-foreground">{rows.length} {rows.length === 1 ? "edit" : "edits"}</span>
              {(rows.length > 1 || boxClosed) && <span className="ml-auto flex flex-wrap items-center gap-1.5" aria-label="Values in order">{segment.path.map((value, index) => <span key={index} className="flex items-center gap-1.5">
                {index > 0 && <ArrowRight aria-hidden="true" className="size-4 text-[var(--review-blue)]" strokeWidth={2.5} />}
                <span className={cn("rounded-md border px-2 py-0.5 text-sm tabular-nums", index === segment.path.length - 1 ? "border-[var(--review-teal)] bg-[var(--review-teal)] font-bold text-white" : "bg-card")}>{cellText(value, change.unit)}{index > 0 && rows.length > 1 && <sup className="ml-1 text-[10px] font-semibold opacity-80">#{index}</sup>}</span></span>)}</span>}
              <ChevronDown aria-hidden="true" className={cn("size-4 shrink-0 text-[var(--review-blue)] transition-transform", !boxClosed && "rotate-180", rows.length <= 1 && !boxClosed && "ml-auto")} />
            </button>
            {!boxClosed && rows.length > 1 && <button aria-expanded={historyOpen} onClick={() => setHistoryKeys(historyOpen ? historyKeys.filter((key) => key !== boxKey) : [...historyKeys, boxKey])} className="flex w-full items-center gap-2 border-b bg-muted/30 px-3 py-2 text-left text-sm font-medium text-[var(--review-blue)] hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--review-blue)]">
              <ChevronDown aria-hidden="true" className={cn("size-4 transition-transform", historyOpen && "rotate-180")} />{historyOpen ? "Hide edit history" : `Show edit history · ${rows.length - 1} earlier ${rows.length - 1 === 1 ? "edit" : "edits"}`}</button>}
            {!boxClosed && <ol className="divide-y">{rows.map((row, index) => ({ event: row.event, index })).filter(({ index }) => historyOpen || index === last).map(({ event, index }) => {
              // The values for this stretch of periods (an edit made for 2027–2031 also covers 2029–2031).
              const cell = event.cells?.find((item) => item.year === segment.years[0]);
              const reach = change.scalar ? "" : periodLabel(event);
              return <li key={event.id} className={cn("flex gap-3 px-3 py-3", index === last && rows.length > 1 && "bg-[var(--review-teal-soft)]/40")}>
                <span aria-hidden="true" className={cn("mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold", index === last ? "border-[var(--review-teal)] bg-[var(--review-teal)] text-white" : "border-[var(--review-line)] bg-card text-muted-foreground")}>{index + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <Avatar name={event.by} className="size-6 text-[10px]" /><span className="text-sm font-bold">{event.by}</span><span className="text-xs text-muted-foreground">{formatDay(event.at)} · {formatClock(event.at)} IST</span>
                    <span className={cn("ml-auto rounded-full px-2.5 py-0.5 text-xs font-semibold", index === last ? "bg-[var(--review-teal)] text-white" : "bg-muted text-muted-foreground")}>{rows.length === 1 ? "Current value" : index === last ? "Final value" : `Replaced by edit ${index + 2}`}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <ValueChange labelled before={cell?.before ?? event.before ?? ""} after={cell?.after ?? event.after ?? ""} unit={change.unit} />
                    {reach && reach !== segment.label && <span className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">Edit made for {reach}</span>}
                  </div>
                  <p className="mt-2 border-l-2 border-[var(--review-line)] pl-3 text-sm italic text-[var(--review-text)]">{event.reason}</p>
                </div>
              </li>;
            })}</ol>}
            {!boxClosed && parts.length > 1 && <PartDecision label={`${where}${segment.label ? ` · ${segment.label}` : ""}`} decision={decisions[partDecisionKey(change.id, boxKey)]} submitted={submitted}
              canAct={canDecide && !decision} onDecision={(status, reason) => onPartDecision(boxKey, status, reason)} />}
          </div>;
        })}</div>}
        {groups.some((group) => group.countries.every((country) => fresh.has(country))) && <p className="mt-2 text-sm text-muted-foreground">New market: these edits were made after the market was added in this version, so there is no value in the parent version to compare with.</p>}
      </section>

      <ReviewActions id={change.id} label={change.label} locked={locked} canDecide={canDecide} submitted={submitted} decision={decision} contributions={contributions}
        decisionEnabled={market === "All markets" || change.countries.length === 1} approveLabel={parts.length > 1 ? "Approve all remaining" : undefined} rejectLabel={parts.length > 1 ? "Reject all remaining" : undefined} onDecision={onDecision} onContribute={onContribute} />
    </div>}
  </article>;
}
