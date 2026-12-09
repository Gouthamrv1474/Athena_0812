"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { getResults, monthlyValues, skuRows, SKU_WEIGHTS, type ResultRow, type ResultSection } from "@/lib/results-data";
import { currencyFor } from "@/lib/currency";
import { useFieldEdits, useFieldValue, useYearFactor } from "@/lib/edit-store";
import type { StepSlug } from "@/lib/steps";
import { ResultsPage } from "../chrome";
import { WORKSPACE_STEPS } from "@/lib/steps";
import { AlgorithmResults } from "../screens/market-estimation";
import { MatrixGroup, SKUS, SkuSplitShell } from "../screens/sku-split-parts";

const th = "border-y border-line-200 bg-surface-sunken py-4 ps-4 pe-2 text-start font-semibold text-ink-800";
type View = "yearly" | "monthly";
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 1 });

/** Read-only counterpart of the Input sheets: row label by year, same table look. */
function ResultTable({ caption, rows, years, view }: { caption: string; rows: ResultRow[]; years: string[]; view: View }) {
  const monthly = view === "monthly";
  const cols = monthly ? years.flatMap((y) => MON.map((m) => `${m} ${y}`)) : years;
  return (
    <div className="overflow-x-auto">
      <table className="w-max min-w-full border-collapse text-xs leading-4 text-ink-800">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col" className={cn(th, "sticky left-0 z-10 w-56 min-w-56")}>Category</th>
            <th scope="col" className={cn(th, "sticky left-56 z-10 w-24 min-w-24 shadow-[1px_0_0_var(--color-line-200)]")}>Unit</th>
            {cols.map((y) => <th key={y} scope="col" className={cn(th, "text-end whitespace-nowrap")}>{y}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-b border-line-200 last:border-b-0">
              <th scope="row" className="sticky left-0 z-[1] w-56 min-w-56 bg-white p-2 ps-4 text-start font-medium shadow-[1px_0_0_var(--color-line-200)]">{r.label}</th>
              <td className="sticky left-56 z-[1] w-24 min-w-24 bg-white p-2 ps-4 text-ink-500 shadow-[1px_0_0_var(--color-line-200)]">{r.unit}</td>
              {(monthly ? monthlyValues(r) : r.values).map((v, i) => <td key={cols[i]} className="p-2 pe-2 text-end tabular-nums">{fmt(v)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Facts({ facts }: { facts: { label: string; value: string }[] }) {
  return (
    <dl className="grid gap-6 p-4 md:grid-cols-2">
      {facts.map((f) => (
        <div key={f.label} className="flex flex-col gap-1">
          <dt className="text-xs leading-4 font-bold text-ink-900">{f.label}</dt>
          <dd className="rounded-fx-md border border-line-200 bg-surface-sunken px-3 py-2 text-sm text-ink-800">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Section({ s, split, years, view }: { s: ResultSection; split: "yes" | "no"; years: string[]; view: View }) {
  if (s.kind === "facts") return <MatrixGroup title={s.title} defaultOpen><Facts facts={s.facts} /></MatrixGroup>;
  if (s.perSku && split === "yes") {
    return (
      <MatrixGroup title={s.title} defaultOpen>
        {SKUS.map((k, i) => (
          <MatrixGroup key={k.n} title={`${k.n} - ${k.d}`} defaultOpen={i === 0}>
            <ResultTable caption={`${s.title}, ${k.n}`} rows={skuRows(s.rows, SKU_WEIGHTS[i])} years={years} view={view} />
          </MatrixGroup>
        ))}
      </MatrixGroup>
    );
  }
  return <MatrixGroup title={s.title} defaultOpen><ResultTable caption={s.title} rows={s.rows} years={years} view={view} /></MatrixGroup>;
}

function ViewToggle({ view, setView }: { view: View; setView: (v: View) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line-200 px-4 py-3">
      <span className="text-xs leading-4 font-semibold text-ink-800">View</span>
      <div role="group" aria-label="Results granularity" className="inline-flex rounded-fx-sm bg-surface-hover p-1">
        {(["yearly", "monthly"] as const).map((v) => (
          <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cn("rounded-fx-sm px-3 py-1 text-xs font-normal text-ink-500 capitalize", view === v && "bg-white font-semibold text-ink-900 shadow-fx-xs")}>{v}</button>
        ))}
      </div>
    </div>
  );
}

/** One Results step, as a section of the single Results page. The layout comes from the Input workspace; the content from `getResults`. */
function ResultStep({ id, slug }: { id: string; slug: Exclude<StepSlug, "assign-co-owners"> }) {
  const factor = useYearFactor();
  const cur = currencyFor(useFieldValue("geography", "Canada"));
  const results = React.useMemo(() => getResults("base", factor, cur), [factor, cur]);
  const edits = useFieldEdits(slug);
  const [view, setView] = React.useState<View>("yearly");
  const step = results.steps[slug];
  const edited: ResultSection | null = edits.length
    ? { kind: "facts", title: "Edited inputs", facts: edits.map((e) => ({ label: e.label, value: `${e.value || "None"} (loaded: ${e.original || "None"})` })) }
    : null;
  return (
    <section id={slug} className="flex scroll-mt-20 flex-col gap-6">
      <SkuSplitShell
        readOnly
        titleId={`${slug}-results-title`}
        title={`${step.title}: Results`}
        renderBody={(split) => [
          <ViewToggle key="view" view={view} setView={setView} />,
          slug === "market-estimation" && <MatrixGroup key="algo" title="Baseline volume by algorithm" defaultOpen><AlgorithmResults /></MatrixGroup>,
          ...(edited ? [...step.sections, edited] : step.sections).map((s) => <Section key={s.title} s={s} split={split} years={results.years} view={view} />),
        ]}
      />
    </section>
  );
}

/** All five Results steps on one page; ResultsPage supplies the jump menu. */
export function ResultsAll({ id }: { id: string }) {
  return (
    <ResultsPage id={id}>
      {WORKSPACE_STEPS.map((s) => <ResultStep key={s.slug} id={id} slug={s.slug} />)}
    </ResultsPage>
  );
}
