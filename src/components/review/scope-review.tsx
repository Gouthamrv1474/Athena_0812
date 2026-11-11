"use client";

import { ArrowRight, ChevronDown } from "lucide-react";
import { Section } from "@/components/forecast/section";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatTimestamp } from "@/lib/display";
import {
  STRUCTURAL_CATEGORIES, STRUCTURAL_LABELS, structuralNature, structuralValues,
  type AssumptionChange, type ChangeNature, type ReviewContribution, type ReviewDecision, type ReviewScope, type ReviewVersion, type StructuralChange,
} from "@/lib/review-data";
import { ReviewActions } from "./review-actions";

type Handlers = {
  submitted: boolean;
  locked: boolean;
  canDecide: boolean;
  decisions: Record<string, ReviewDecision>;
  contributions: ReviewContribution[];
  onDecision: (id: string, status: ReviewDecision["status"], reason: string) => boolean | undefined;
  onContribute: (id: string, reason: string) => boolean | undefined;
};

/** Colour coding for the nature of a change: added (green), removed (red), modified (amber). */
export const NATURE: Record<ChangeNature, { label: string; badge: string; edge: string }> = {
  added: { label: "Added", badge: "border-emerald-300 bg-emerald-100 text-emerald-900", edge: "border-l-emerald-600" },
  removed: { label: "Removed", badge: "border-red-300 bg-red-100 text-red-900", edge: "border-l-red-600" },
  modified: { label: "Modified", badge: "border-amber-300 bg-amber-100 text-amber-900", edge: "border-l-amber-500" },
};
function NatureBadge({ nature }: { nature: ChangeNature }) {
  return <span className={cn("inline-flex items-center rounded border px-2 py-0.5 text-sm font-bold", NATURE[nature].badge)}>{NATURE[nature].label}</span>;
}

/** Structural and scope changes: before/after context, who, when and why. Each is its own record. */
export function StructuralChanges({ changes, handlers, empty, valuesFor }: { changes: StructuralChange[]; handlers: Handlers; empty?: string; valuesFor?: (change: StructuralChange) => ReturnType<typeof structuralValues> }) {
  if (!changes.length) return empty ? <p className="text-sm text-muted-foreground">{empty}</p> : null;
  return <ol className="space-y-3">{[...changes].sort((a, b) => Date.parse(a.at) - Date.parse(b.at)).map((change) => <li key={change.id} className={cn("rounded-lg border border-l-4 bg-card p-4", NATURE[structuralNature(change.kind)].edge)}>
    <div className="flex flex-wrap items-center gap-2">
      <NatureBadge nature={structuralNature(change.kind)} />
      <span className="text-sm font-medium text-muted-foreground">{STRUCTURAL_LABELS[change.kind]}</span>
      <span className="text-base font-bold text-[var(--review-ink)]">{change.subject}</span>
      <span className="text-sm text-muted-foreground">· {change.section}</span>
    </div>
    <p className="mt-2 flex flex-wrap items-center gap-2 text-sm"><span className="text-muted-foreground">{change.before}</span><ArrowRight aria-hidden="true" className="size-3.5 text-muted-foreground" /><span className="sr-only">changed to</span><span className="font-bold">{change.after}</span></p>
    {(() => {
      const values = valuesFor?.(change);
      if (!values) return null;
      const nature = structuralNature(change.kind);
      return <details open className={cn("mt-3 rounded-lg border", nature === "removed" ? "border-red-200 bg-red-50/50" : "border-emerald-200 bg-emerald-50/50")}>
        <summary className="cursor-pointer px-3 py-2 text-sm font-bold text-[var(--review-ink)]">{values.heading} <span className="font-normal text-muted-foreground">· {values.period}</span></summary>
        <div className="grid gap-x-6 gap-y-3 border-t px-3 py-3 sm:grid-cols-2">{values.sections.map((entry) => <div key={entry.section}>
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--review-blue)]">{entry.section}</p>
          <dl className="mt-1 space-y-1">{entry.items.map((item) => <div key={item.label} className="flex justify-between gap-3 text-sm"><dt className="text-muted-foreground">{item.label}</dt><dd className="text-right font-semibold tabular-nums text-[var(--review-ink)]">{item.value}</dd></div>)}</dl>
        </div>)}</div>
      </details>;
    })()}
    <p className="mt-2 text-sm"><span className="font-bold">{change.by}</span> <span className="text-muted-foreground">· {formatTimestamp(change.at)}</span></p>
    <p className="mt-1 text-sm text-[var(--review-text)]">{change.reason}</p>
    <div className="mt-3 border-t pt-3"><ReviewActions id={change.id} label={`${STRUCTURAL_LABELS[change.kind]}: ${change.subject}`} locked={handlers.locked} canDecide={handlers.canDecide} submitted={handlers.submitted}
      decision={handlers.decisions[change.id]} contributions={handlers.contributions.filter((item) => item.assumptionId === change.id)}
      onDecision={(status, reason) => handlers.onDecision(change.id, status, reason)} onContribute={(reason) => handlers.onContribute(change.id, reason)} /></div>
  </li>)}</ol>;
}

/** Forecast attributes that cannot change within a forecast. */
const FIXED_FACTS: [string, (scope: ReviewScope) => string][] = [
  ["Product name", (scope) => scope.product], ["Molecule", (scope) => scope.molecule], ["Therapy area", (scope) => scope.therapyArea],
  ["Indication", (scope) => scope.indication], ["Workstream", (scope) => scope.workstream],
];

export type VersionLineage = { label: string; parentLabel?: string; baseLabel: string; status: string };

export function ScopeReview({ scope, lineage }: { scope: ReviewScope; lineage: VersionLineage }) {
  return <Section title="Forecast scope" description="These attributes define the forecast and stay the same in every version. Anything else about the setup that differs from the version it derives from is a structural change, shown next.">
    <p className="rounded-lg bg-[var(--review-pale)] p-3 text-sm text-[var(--review-ink)]">
      <span className="font-bold">Version {lineage.label}</span>{lineage.parentLabel ? <> is derived from <span className="font-bold">Version {lineage.parentLabel}</span>{lineage.parentLabel !== lineage.baseLabel && <> (Base: Version {lineage.baseLabel})</>}</> : <> is the Base version: the forecast as loaded at the start of this update</>}. {lineage.status}
    </p>
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 xl:grid-cols-5">{FIXED_FACTS.map(([label, read]) => <div key={label}><dt className="text-sm font-bold text-muted-foreground">{label}</dt><dd className="text-base text-[var(--review-ink)]">{read(scope)}</dd></div>)}</dl>
  </Section>;
}

/** The setup values a category covers, as they stand in this version, so changes can be read in context. */
function currentSetup(categoryId: string, scope: ReviewScope): [string, string][] {
  if (categoryId === "setup") return [["Product category", scope.category], ["Forecast cycle", scope.cycle], ["Program stage", scope.programStage], ["Forecast horizon", scope.horizon], ["Scenarios", scope.scenarios.join(", ")]];
  if (categoryId === "methodology") return [["Market estimation approach", scope.methodology], ["Pricing method", scope.pricingMethodology]];
  return [];
}

export function StructuralReview({ version, scope, loadedMarkets, baseModel, parentLabel, market, expand, handlers }: { baseModel: AssumptionChange[]; expand?: { open: boolean; n: number }; version: ReviewVersion; scope: ReviewScope; loadedMarkets: ReviewScope["markets"]; parentLabel?: string; market: string; handlers: Handlers }) {
  // A market filter keeps that market's changes; changes that apply to the whole forecast stay visible.
  const structural = version.structural.filter((change) => market === "All markets" || !change.market || change.market === market);
  const total = structural.length;
  const known = new Set(STRUCTURAL_CATEGORIES.flatMap((category) => category.kinds));
  const uncategorised = structural.filter((change) => !known.has(change.kind));
  return <Section title="Structural changes" description={`How the forecast's setup differs from ${parentLabel ? `Version ${parentLabel}` : "the loaded forecast"}, by category: markets, setup, methodology, events and channels. Each change keeps its before and after, who made it, when and why.`}>
    <p className="text-sm text-muted-foreground">{total ? `${total} structural ${total === 1 ? "change" : "changes"} in this version.` : "No structural changes. The setup matches the version this one derives from."}</p>
    <div className="space-y-4">{STRUCTURAL_CATEGORIES.map((category) => {
      const changes = structural.filter((change) => category.kinds.includes(change.kind));
      const setup = currentSetup(category.id, scope);
      const markets = category.id === "markets";
      // Each market's change in this version; removed markets are no longer in the scope, so they are listed from the loaded scope.
      const natureOf = new Map(changes.filter((change) => change.market).map((change) => [change.market, structuralNature(change.kind)] as const));
      const rows = [...scope.markets, ...loadedMarkets.filter((item) => natureOf.get(item.country) === "removed" && !scope.markets.some((entry) => entry.country === item.country))]
        .filter((item) => market === "All markets" || item.country === market);
      const counts = (["added", "removed", "modified"] as const).map((nature) => [nature, changes.filter((change) => structuralNature(change.kind) === nature).length] as const).filter(([, count]) => count > 0);
      return <details key={`${category.id}:${expand?.n ?? 0}`} open={(expand && expand.n > 0 ? expand.open : false) || undefined} className="group/category rounded-lg border bg-card">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-[var(--review-pale)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--review-blue)] [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1"><span className="block text-base font-bold text-[var(--review-ink)]">{category.label}</span><span className="block text-sm text-muted-foreground">{category.description}</span></span>
          {changes.length ? <span className="flex shrink-0 flex-wrap justify-end gap-1.5">{counts.map(([nature, count]) => <span key={nature} className={cn("rounded border px-2 py-0.5 text-sm font-medium", NATURE[nature].badge)}>{count} {NATURE[nature].label.toLowerCase()}</span>)}</span>
            : <span className="shrink-0 rounded-md bg-muted px-2 py-1 text-sm font-medium text-muted-foreground">No changes</span>}
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-[var(--review-blue)] transition-transform group-open/category:rotate-180" />
        </summary>
        <div className="space-y-4 border-t p-4">
          {setup.length > 0 && <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">{setup.map(([label, value]) => <div key={label}><dt className="text-sm font-bold text-muted-foreground">{label} (this version)</dt><dd className="text-base text-[var(--review-ink)]">{value}</dd></div>)}</dl>}
          {markets && <div>
            <p className="mb-2 text-sm text-muted-foreground">Markets in this version{scope.mappingNote ? `. ${scope.mappingNote}` : ""}</p>
            <Table>
              <TableHeader><TableRow><TableHead>Country / region</TableHead><TableHead>Mapped to</TableHead><TableHead>Market type</TableHead><TableHead>Change vs. parent version</TableHead></TableRow></TableHeader>
              <TableBody>{rows.map((item) => {
                const nature = natureOf.get(item.country);
                return <TableRow key={item.country} className={cn(nature === "added" && "bg-emerald-50", nature === "removed" && "bg-red-50", nature === "modified" && "bg-amber-50")}>
                  <TableCell className={cn("font-medium", nature === "removed" && "line-through")}>{item.country}</TableCell><TableCell>{item.cluster}</TableCell>
                  <TableCell><span className={cn("rounded px-2 py-0.5 text-sm", item.type === "Primary" ? "bg-[var(--review-pale)] text-[var(--review-ink)]" : "bg-[var(--review-warm)] text-[var(--review-ink)]")}>{item.type}</span></TableCell>
                  <TableCell>{nature ? <NatureBadge nature={nature} /> : <span className="text-sm text-muted-foreground">Unchanged</span>}</TableCell>
                </TableRow>;
              })}</TableBody>
            </Table>
          </div>}
          <StructuralChanges changes={changes} handlers={handlers} valuesFor={(item) => structuralValues(item, version.assumptions, baseModel)} empty={`No ${category.label.toLowerCase()} changes in this version.`} />
        </div>
      </details>;
    })}</div>
    {uncategorised.length > 0 && <StructuralChanges changes={uncategorised} handlers={handlers} />}
  </Section>;
}
