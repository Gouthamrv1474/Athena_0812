"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, GitBranch, History, Layers, MessageSquare, Pencil, Search, Send, XCircle, type LucideIcon } from "lucide-react";
import { Section, inputClass } from "@/components/forecast/section";
import { cn } from "@/lib/utils";
import { formatClock, formatDay } from "@/lib/display";
import { batchEvents, editSequence, periodLabel, type EditPosition, structuralNature, STRUCTURAL_LABELS, type ChangeNature, type ReviewAuditEntry, type ReviewVersion } from "@/lib/review-data";
import { Avatar, ValueChange, marketsLabel } from "./change-timeline";

type Kind = "inputs" | "structural" | "notes" | "workflow";
type Row = {
  id: string; kind: Kind; icon: LucideIcon; tone: string; label: string; at: string; by: string; title: string;
  context?: string; hint?: string; where?: string; seq?: EditPosition; reason: string; change?: Pick<ReviewAuditEntry, "before" | "after" | "unit">; text?: { before: string; after: string }; nature?: ChangeNature;
};

const NATURE_TONE: Record<ChangeNature, string> = { added: "bg-emerald-100 text-emerald-800", removed: "bg-red-100 text-red-800", modified: "bg-amber-100 text-amber-900" };
const NATURE_LABEL: Record<ChangeNature, string> = { added: "Added", removed: "Removed", modified: "Modified" };
const FILTERS: [Kind | "all", string][] = [["all", "Everything"], ["inputs", "Input edits"], ["structural", "Structural changes"], ["notes", "Notes"], ["workflow", "Submission & decisions"]];

function describe(entry: ReviewAuditEntry, countries: string[] = [entry.country ?? ""]): Row {
  const base = { id: entry.id, at: entry.at, by: entry.by, reason: entry.reason };
  if (entry.kind === "assumption") return { ...base, kind: "inputs", icon: Pencil, tone: "bg-[var(--review-pale)] text-[var(--review-blue)]", label: "Input edit", title: entry.assumption,
    context: [marketsLabel(countries.length > 1 ? countries : [entry.country ?? ""]), entry.year !== undefined ? periodLabel(entry) : ""].filter(Boolean).join(" · "), hint: countries.length > 1 ? countries.join(", ") : undefined, where: marketsLabel(countries.length > 1 ? countries : [entry.country ?? ""]), change: { before: entry.before, after: entry.after, unit: entry.unit } };
  if (entry.kind === "contribution") return { ...base, kind: "notes", icon: MessageSquare, tone: "bg-slate-100 text-slate-700", label: "Note", title: entry.assumption };
  if (entry.kind === "submission") return { ...base, kind: "workflow", icon: Send, tone: "bg-indigo-100 text-indigo-800", label: "Submitted", title: "Submitted for Approver approval" };
  if (entry.kind === "decision") {
    const rejected = /reject/i.test(entry.assumption) || /rejected/i.test(entry.reason);
    return { ...base, kind: "workflow", icon: rejected ? XCircle : CheckCircle2, tone: rejected ? "bg-red-100 text-red-800" : "bg-emerald-100 text-emerald-800", label: rejected ? "Rejected" : "Approved", title: entry.assumption };
  }
  if (entry.kind === "version") return { ...base, kind: "workflow", icon: GitBranch, tone: "bg-slate-100 text-slate-700", label: "Version", title: entry.assumption };
  return { ...base, kind: "workflow", icon: History, tone: "bg-slate-100 text-slate-700", label: "Earlier review", title: entry.assumption };
}

export function AuditTrail({ version, country }: { version: ReviewVersion; country: string }) {
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState("newest");
  const [filter, setFilter] = useState<Kind | "all">("all");
  // Input edits, structural changes, notes and workflow events in one chronological record.
  const structural: Row[] = version.structural.map((item) => {
    const nature = structuralNature(item.kind);
    return { id: item.id, kind: "structural", icon: Layers, tone: NATURE_TONE[nature], label: NATURE_LABEL[nature], at: item.at, by: item.by, title: `${STRUCTURAL_LABELS[item.kind]}: ${item.subject}`,
      context: item.section, reason: item.reason, text: { before: item.before, after: item.after }, nature };
  });
  // An edit made to several markets at once appears once, with every market it applied to.
  const sequences = new Map<string, Map<string, EditPosition>>();
  const sequenceOf = (id: string) => { if (!sequences.has(id)) sequences.set(id, editSequence(version.audit, id, version.assumptions.find((item) => item.id === id)?.scalar)); return sequences.get(id)!; };
  const inputEdits = batchEvents(version.audit.filter((entry) => entry.kind === "assumption")).map(({ event, countries }) => ({ event, row: { ...describe(event, countries), seq: sequenceOf(event.assumptionId ?? "").get(event.id) } }));
  const batched = new Map(inputEdits.map(({ event, row }) => [event.id, row]));
  const grouped = new Set(version.audit.filter((entry) => entry.kind === "assumption" && !batched.has(entry.id)).map((entry) => entry.id));
  const all = [...version.audit.filter((entry) => !grouped.has(entry.id)).map((entry) => batched.get(entry.id) ?? describe(entry)), ...structural];
  const scoped = all.filter((row) => country === "All markets" || !row.context || row.context.startsWith(country) || (row.hint ?? "").includes(country) || row.kind !== "inputs");
  const counts = Object.fromEntries(FILTERS.map(([key]) => [key, key === "all" ? scoped.length : scoped.filter((row) => row.kind === key).length]));
  const needle = query.trim().toLowerCase();
  const rows = scoped.filter((row) => (filter === "all" || row.kind === filter) && (!needle || `${row.by} ${row.title} ${row.reason} ${row.context ?? ""}`.toLowerCase().includes(needle)))
    .sort((a, b) => (Date.parse(a.at) - Date.parse(b.at)) * (order === "oldest" ? 1 : -1));
  const days = rows.reduce<{ day: string; rows: Row[] }[]>((groups, row) => {
    const day = formatDay(row.at);
    const last = groups.at(-1);
    if (last?.day === day) last.rows.push(row); else groups.push({ day, rows: [row] });
    return groups;
  }, []);

  return <Section title="Activity log" description="Everything that happened in this version, as it happened: input edits, structural changes, notes, submission and Approver decisions. Repeated edits to the same value are never merged.">
    {!all.length ? <div className="rounded-lg border border-dashed px-5 py-10 text-center"><History className="mx-auto size-6 text-muted-foreground" /><p className="mt-3 text-sm font-medium">No changes yet</p><p className="mt-1 text-sm text-muted-foreground">This is the loaded Base version. The first edit will appear here with who made it, when, and why.</p></div> : <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filter the activity log" className="flex flex-wrap gap-2">{FILTERS.map(([key, label]) => <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}
          className={cn("rounded-full border px-3 py-1 text-sm font-medium", filter === key ? "border-[var(--review-blue)] bg-[var(--review-blue)] text-white" : "bg-card text-[var(--review-blue)] hover:bg-[var(--review-pale)]")}>{label} <span className={filter === key ? "text-white/80" : "text-muted-foreground"}>{counts[key]}</span></button>)}</div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input aria-label="Search the activity log" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search person, parameter or reason" className={cn(inputClass, "pl-9 sm:w-72")} /></div>
          <select aria-label="Order" className={cn(inputClass, "w-auto")} value={order} onChange={(event) => setOrder(event.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select>
        </div>
      </div>
      <div data-audit-trail className="space-y-6">{days.map(({ day, rows: items }) => <section key={day} aria-label={day}>
        <h3 className="mb-3 flex items-center gap-3 text-sm font-bold text-[var(--review-ink)]"><span>{day}</span><span className="h-px flex-1 bg-[var(--review-line)]" /><span className="font-normal text-muted-foreground">{items.length} {items.length === 1 ? "event" : "events"}</span></h3>
        <ol className="space-y-3">{items.map((row) => {
          const Icon = row.icon;
          return <li key={row.id} className="flex gap-3">
            <Avatar name={row.by} className="mt-1" />
            <div className={cn("min-w-0 flex-1 rounded-xl border p-3", row.seq ? (row.seq.current ? "border-l-4 border-l-[var(--review-teal)] bg-card" : "bg-muted/30") : "bg-card")}>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-sm font-bold">{row.by}</span><span className="text-xs text-muted-foreground">{formatClock(row.at)} IST</span>
                {row.seq && <span className="flex items-center gap-1.5"><span className="rounded bg-[var(--review-ink)] px-1.5 py-0.5 text-xs font-bold text-white">{row.where ? `${row.where} · ` : ""}Edit {row.seq.position} of {row.seq.total}</span>
                  <span className={cn("rounded px-1.5 py-0.5 text-xs font-semibold", row.seq.current && !row.seq.partial ? "bg-[var(--review-teal)] text-white" : row.seq.partial ? "bg-amber-100 text-amber-900" : "bg-muted text-muted-foreground")}>{row.seq.partial ? `Latest for ${row.seq.partial.holds} · replaced for ${row.seq.partial.replaced} by edit ${row.seq.replacedBy}` : row.seq.current ? `Latest${row.where ? ` for ${row.where}` : ""}` : row.seq.replacedBy ? `Replaced by edit ${row.seq.replacedBy}` : "Replaced"}</span></span>}
                <span className={cn("ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", row.tone)}><Icon aria-hidden="true" className="size-3.5" />{row.label}</span>
              </div>
              <p className="mt-1.5 text-base font-semibold text-[var(--review-ink)]">{row.title}{row.context && <span title={row.hint} className="text-sm font-normal text-muted-foreground"> · {row.context}</span>}</p>
              {row.change && row.change.before !== undefined && row.change.after !== undefined && row.change.unit && <div className="mt-2"><ValueChange labelled before={row.change.before} after={row.change.after} unit={row.change.unit} /></div>}
              {row.text && <p className="mt-2 flex flex-wrap items-center gap-2 text-sm"><span className="text-muted-foreground line-through decoration-1">{row.text.before}</span><ArrowRight aria-hidden="true" className="size-4 text-[var(--review-blue)]" strokeWidth={2.5} /><span className="sr-only"> changed to </span><span className="font-bold">{row.text.after}</span></p>}
              {row.reason && <p className="mt-2 border-l-2 border-[var(--review-line)] pl-3 text-sm italic text-[var(--review-text)]">{row.reason}</p>}
            </div>
          </li>;
        })}</ol>
      </section>)}</div>
      {!rows.length && <p className="py-5 text-center text-sm text-muted-foreground">Nothing matches these filters.</p>}
    </>}
  </Section>;
}
