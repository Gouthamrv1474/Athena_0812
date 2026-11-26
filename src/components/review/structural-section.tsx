"use client";

import { ArrowRight, ChevronDown, FlaskConical, Hash, Stethoscope, Tag } from "lucide-react";
import { Section } from "@/components/forecast/section";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatTimestamp } from "@/lib/display";
import { BASE_EVENTS, CONFIG_OPTIONS, SETUP_PAGES, baseSetup, setupRows, type SetupPageSlug, type SetupRow, type SetupState } from "@/lib/setup-config";
import { STRUCTURAL_LABELS, structuralNature, REVIEW_STEPS, type ChangeNature, type StructuralChange } from "@/lib/review-model";
import { ItemDecision, type DecisionHandlers } from "./decision";

export const NATURE: Record<ChangeNature, { label: string; badge: string; edge: string }> = {
  added: { label: "Added", badge: "border-emerald-300 bg-emerald-100 text-emerald-900", edge: "border-l-emerald-600" },
  removed: { label: "Removed", badge: "border-red-300 bg-red-100 text-red-900", edge: "border-l-red-600" },
  modified: { label: "Modified", badge: "border-amber-300 bg-amber-100 text-amber-900", edge: "border-l-amber-500" },
};
const ROW_TINT = { added: "bg-emerald-50", removed: "bg-red-50", modified: "bg-amber-50", unchanged: "" } as const;
const badge = (nature: ChangeNature) => <span className={cn("inline-flex rounded border px-2 py-0.5 text-sm font-bold", NATURE[nature].badge)}>{NATURE[nature].label}</span>;

/** Audit records for structural changes: before and after, who, when, why, and the Forecast Owner's decision. */
function Records({ changes, handlers, empty }: { changes: StructuralChange[]; handlers: DecisionHandlers; empty: string }) {
  if (!changes.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return <ol className="space-y-3">{[...changes].sort((a, b) => Date.parse(a.at) - Date.parse(b.at)).map((change) => <li key={change.id} className={cn("rounded-lg border border-l-4 bg-card p-4", NATURE[structuralNature(change.kind)].edge)}>
    <div className="flex flex-wrap items-center gap-2">{badge(structuralNature(change.kind))}<span className="text-sm font-medium text-muted-foreground">{STRUCTURAL_LABELS[change.kind]}</span><span className="text-base font-bold text-[var(--review-ink)]">{change.subject}</span></div>
    <p className="mt-2 flex flex-wrap items-center gap-2 text-sm"><span className="text-muted-foreground">{change.before}</span><ArrowRight aria-hidden="true" className="size-3.5 text-muted-foreground" /><span className="sr-only">changed to</span><span className="font-bold">{change.after}</span></p>
    <p className="mt-2 text-sm"><span className="font-bold">{change.by}</span> <span className="text-muted-foreground">· {formatTimestamp(change.at)}</span></p>
    <p className="mt-1 text-sm">{change.reason}</p>
    <div className="mt-3 border-t pt-3"><ItemDecision id={change.id} label={`${STRUCTURAL_LABELS[change.kind]}: ${change.subject}`} handlers={handlers} /></div>
  </li>)}</ol>;
}

function Card({ title, summary, rows, changes, handlers, expand, firstColumn, unchangedLabel }: { title: string; summary: string; rows: SetupRow[]; changes: StructuralChange[]; handlers: DecisionHandlers; expand?: { open: boolean; n: number }; firstColumn: string; unchangedLabel: string }) {
  const changed = rows.filter((row) => row.status !== "unchanged");
  const unchanged = rows.filter((row) => row.status === "unchanged");
  const counts = (["added", "removed", "modified"] as const).map((status) => [status, changed.filter((row) => row.status === status).length] as const).filter(([, count]) => count > 0);
  return <details key={`${title}:${expand?.n ?? 0}`} open={(expand && expand.n > 0 ? expand.open : false) || undefined} className="group/card rounded-lg border bg-card">
    <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-[var(--review-pale)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--review-blue)] [&::-webkit-details-marker]:hidden">
      <span className="min-w-0 flex-1"><span className="block text-base font-bold text-[var(--review-ink)]">{title}</span><span className="block text-sm text-muted-foreground">{summary}, {changed.length} changed</span></span>
      {counts.length ? <span className="flex shrink-0 flex-wrap justify-end gap-1.5">{counts.map(([status, count]) => <span key={status} className={cn("rounded border px-2 py-0.5 text-sm font-medium", NATURE[status].badge)}>{count} {status}</span>)}</span>
        : <span className="shrink-0 rounded-md bg-muted px-2 py-1 text-sm font-medium text-muted-foreground">No changes</span>}
      <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-[var(--review-blue)] transition-transform group-open/card:rotate-180" />
    </summary>
    <div className="space-y-4 border-t p-4">
      {changed.length > 0 && <div className="overflow-x-auto"><Table>
        <TableHeader><TableRow><TableHead>{firstColumn}</TableHead><TableHead>Version 1</TableHead><TableHead>This version</TableHead><TableHead>Change</TableHead></TableRow></TableHeader>
        <TableBody>{changed.map((row) => <TableRow key={row.key} className={ROW_TINT[row.status]}>
          <TableCell className={cn("font-medium", row.status === "removed" && "line-through")}>{row.label}</TableCell><TableCell>{row.before}</TableCell><TableCell className="font-semibold">{row.current}</TableCell>
          <TableCell>{badge(row.status as ChangeNature)}</TableCell>
        </TableRow>)}</TableBody></Table></div>}
      <Records changes={changes} handlers={handlers} empty="No changes in this version." />
      {unchanged.length > 0 && <details className="rounded-lg border bg-muted/30">
        <summary className="cursor-pointer px-3 py-2 text-sm font-bold text-[var(--review-ink)]">{unchanged.length} unchanged {unchangedLabel}</summary>
        <dl className="grid gap-x-6 gap-y-2 border-t px-3 py-3 sm:grid-cols-2 xl:grid-cols-3">{unchanged.map((row) => <div key={row.key}><dt className="text-sm text-muted-foreground">{row.label}</dt><dd className="text-sm font-medium text-[var(--review-ink)]">{row.current}</dd></div>)}</dl>
      </details>}
    </div>
  </details>;
}

/** What each Workspace page lets the team select or add, compared with Version 1. SKU Split is one setting that the Segmentation, Launch Details and Demand & Revenue pages all show. */
function stepRows(step: string, state: SetupState): SetupRow[] {
  const base = baseSetup();
  const pick = (id: string): SetupRow => ({ key: id, label: CONFIG_OPTIONS[id].label, before: base.config[id], current: state.config[id], status: base.config[id] === state.config[id] ? "unchanged" : "modified" });
  if (step === "market-estimation") return [pick("methodology")];
  if (step === "market-events") {
    // Each event is a column on the page. Adding one is a structural change; changing an event's start date, TTP or impact is a parameter change.
    return [...new Set([...BASE_EVENTS, ...state.events])].map((name): SetupRow => ({ key: `event-${name}`, label: name, before: BASE_EVENTS.includes(name) ? "Present" : "Not present", current: state.events.includes(name) ? "Present" : "Removed",
      status: BASE_EVENTS.includes(name) === state.events.includes(name) ? "unchanged" : state.events.includes(name) ? "added" : "removed" }));
  }
  // SKU Split is chosen on Market Segmentation; Launch Details and Demand & Revenue Estimation only follow it, so it is listed once, there.
  if (step === "market-segmentation") return [pick("sku-split")];
  if (step === "demand-revenue") return [pick("revenue-method")];
  return [];
}

export function StructuralSection({ structural, state, parentLabel, expand, handlers }: { structural: StructuralChange[]; state: SetupState; parentLabel?: string; expand?: { open: boolean; n: number }; handlers: DecisionHandlers }) {
    return <Section title="Structural changes" description={`How the Forecast Setup and the Workspace selections differ from ${parentLabel ? `Version ${parentLabel}` : "Version 1"}. Changed items come first with their audit records; unchanged items stay collapsed.`}>
    <p className="text-sm text-muted-foreground">{structural.length ? `${structural.length} structural ${structural.length === 1 ? "change" : "changes"} in this version.` : "No structural changes. The Setup and selections match Version 1."}</p>
    <div className="space-y-4">
      <h3 className="text-base font-bold text-[var(--review-ink)]">Forecast Setup pages</h3>
      {SETUP_PAGES.map((page) => {
        const rows = setupRows(page.slug as SetupPageSlug, state);
        const noun = page.slug === "sku-pack" ? "SKUs" : page.slug === "market-channel" ? "segmentation items" : page.slug === "scope" ? "settings" : "fields";
        return <Card key={`${page.slug}:${expand?.n ?? 0}`} title={page.label} summary={`${rows.length} ${noun}`} rows={rows} changes={structural.filter((change) => change.page === page.slug)} handlers={handlers} expand={expand}
          firstColumn={page.slug === "sku-pack" ? "Pack details" : page.slug === "market-channel" ? "Item" : page.slug === "scope" ? "Setting" : "Field"} unchangedLabel={noun} />;
      })}
      <h3 className="pt-2 text-base font-bold text-[var(--review-ink)]">Workspace pages</h3>
      <p className="text-sm text-muted-foreground">Selections on each Forecast Workspace page, and events added on Market Events, in the same order as the Forecast tab.</p>
      {REVIEW_STEPS.map((step) => ({ step, rows: stepRows(step.slug, state) })).filter(({ rows }) => rows.length).map(({ step, rows }, index) => {
        return <Card key={`${step.slug}:${expand?.n ?? 0}`} title={`${index + 1}. ${step.label}`} summary={`${rows.length} ${step.slug === "market-events" ? (rows.length === 1 ? "event" : "events") : rows.length === 1 ? "selection" : "selections"}`} rows={rows} changes={structural.filter((change) => change.page === step.slug)} handlers={handlers} expand={expand} firstColumn={step.slug === "market-events" ? "Event" : "Selection"} unchangedLabel={step.slug === "market-events" ? "events" : "selections"} />;
      })}
    </div>
  </Section>;
}

/** The four attributes that never change for a drug. */
export function ScopeSection({ product, molecule, therapyArea, state, lineage }: { product: string; molecule: string; therapyArea: string; state: SetupState; lineage: { label: string; parentLabel?: string; baseLabel: string; status: string } }) {
  const facts: { label: string; value: string; icon: React.ReactNode }[] = [
    { label: "Project ID", value: state.values["project-id"], icon: <Hash aria-hidden="true" className="size-5" /> },
    { label: "Forecast name", value: product, icon: <Tag aria-hidden="true" className="size-5" /> },
    { label: "Molecule / Product", value: molecule, icon: <FlaskConical aria-hidden="true" className="size-5" /> },
    { label: "Therapy area", value: therapyArea, icon: <Stethoscope aria-hidden="true" className="size-5" /> },
  ];
  return <Section title="Scope" description="These four attributes identify the forecast and never change. Everything else on the Setup pages can change between versions and is compared with Version 1 under Structural changes.">
    <p className="rounded-lg bg-[var(--review-pale)] p-3 text-sm text-[var(--review-ink)]"><span className="font-bold">Version {lineage.label}</span>{lineage.parentLabel ? <> is derived from <span className="font-bold">Version {lineage.parentLabel}</span>{lineage.parentLabel !== lineage.baseLabel && <> (Base: Version {lineage.baseLabel})</>}</> : <> is the Base version: the forecast as loaded at the start of this update</>}. {lineage.status}</p>
    <dl aria-label="Forecast identity" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{facts.map((fact) => <div key={fact.label} className="flex items-start gap-3 rounded-xl border bg-card p-4 shadow-sm">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--review-pale)] text-[var(--review-blue)]">{fact.icon}</span>
      <div className="min-w-0"><dt className="text-sm font-medium text-muted-foreground">{fact.label}</dt><dd className="mt-0.5 break-words text-lg font-bold leading-snug text-[var(--review-ink)]">{fact.value}</dd></div>
    </div>)}</dl>
  </Section>;
}
