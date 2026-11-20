"use client";

import * as React from "react";
import { CheckCircle2, ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { ASSUMPTIONS, COUNTRIES, fmtImpact, fmtValue, impactOf, round1 } from "@/lib/governance/assumptions";
import type { GovCase } from "@/lib/governance/engine";
import { aggregate, reconciles, sharesAddUp } from "@/lib/granularity";
import { cn } from "@/lib/utils";
import { Pill } from "./kit";

const th = "px-2.5 py-2 text-left text-[11px] font-semibold text-muted-foreground";
const td = "px-2.5 py-2 align-top text-sm";

type CountryLine = { code: string; name: string; weight: number; baseline: number; value: number; changed: boolean; evidence: string; impact: number; review?: "accepted" | "rejected" };
type Line = { id: string; label: string; unit: string; baseline: number; consolidated: number; effect: number; detailEffect: number; countries: CountryLine[]; changedCount: number };

/** One line per assumption that any country changed, built from the countries' own values. The summary is derived from the detail. */
export function rollupLines(c: GovCase): Line[] {
  const weights = COUNTRIES.map((k) => k.weight);
  return ASSUMPTIONS.map((a) => {
    const baseline = c.assumptions[a.id];
    const countries: CountryLine[] = COUNTRIES.map((k) => {
      const p = c.proposals[k.code]?.[a.id];
      const value = p ? p.value : baseline;
      return { code: k.code, name: k.name, weight: k.weight, baseline, value, changed: !!p && p.value !== baseline, evidence: p?.evidence ?? "", impact: impactOf(a, baseline, value, k.weight), review: c.review[k.code]?.[a.id]?.status };
    });
    const consolidated = aggregate(countries.map((x) => x.value), "avg", weights);
    return {
      id: a.id,
      label: a.label,
      unit: a.unit,
      baseline,
      consolidated: round1(consolidated),
      effect: impactOf(a, baseline, consolidated, 1),
      detailEffect: round1(countries.reduce((s, x) => s + x.impact, 0)),
      countries,
      changedCount: countries.filter((x) => x.changed).length,
    };
  }).filter((l) => l.changedCount > 0);
}

/**
 * Progressive granularity for Country input: start with one line per assumption (the global view), open a line to see
 * each country behind it. Nothing is lost by opening or closing; the summary is always the sum of what is underneath.
 */
export function AssumptionRollup({ c, showStatus }: { c: GovCase; showStatus?: boolean }) {
  const lines = React.useMemo(() => rollupLines(c), [c]);
  const [open, setOpen] = React.useState<ReadonlySet<string>>(new Set());
  const uid = React.useId();
  if (lines.length === 0) return <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">No country changes in this cycle.</p>;

  const toggle = (id: string) => setOpen((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const allOpen = lines.every((l) => open.has(l.id));
  const shares = sharesAddUp(COUNTRIES.map((k) => k.weight));
  const total = round1(lines.reduce((s, l) => s + l.effect, 0));
  const mismatches = lines.filter((l) => !reconciles(l.effect, [l.detailEffect], "sum", undefined, 0.15).ok);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">One line per assumption. Open a line to see each country behind it.</p>
        <Button size="sm" variant="outline" onClick={() => setOpen(allOpen ? new Set() : new Set(lines.map((l) => l.id)))}>{allOpen ? "Close all" : "Open all"}</Button>
      </div>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full">
          <caption className="sr-only">Country changes rolled up by assumption. Each row can be opened to show the countries.</caption>
          <thead className="border-b bg-muted/40">
            <tr>
              <th scope="col" className={th}>Assumption</th>
              <th scope="col" className={th}>Global value: now → consolidated</th>
              <th scope="col" className={th}>Countries changed</th>
              {showStatus && <th scope="col" className={th}>Region review</th>}
              <th scope="col" className={cn(th, "text-right")}>2031 net sales</th>
            </tr>
          </thead>
          {lines.map((l) => {
            const a = ASSUMPTIONS.find((x) => x.id === l.id)!;
            const isOpen = open.has(l.id);
            const rid = `${uid}-${l.id}`;
            const accepted = l.countries.filter((x) => x.review === "accepted").length;
            const rejected = l.countries.filter((x) => x.review === "rejected").length;
            const pending = l.countries.filter((x) => x.changed && !x.review).length;
            return (
              <tbody key={l.id} id={rid} className="divide-y border-t first:border-t-0">
                <tr className={cn("bg-muted/20", isOpen && "bg-gold-50/60")}>
                  <th scope="row" className={cn(td, "text-left font-medium text-navy-900")}>
                    <button type="button" aria-expanded={isOpen} aria-controls={rid} onClick={() => toggle(l.id)} className="flex items-center gap-1.5 text-left hover:text-navy-600 focus-visible:outline-2">
                      {isOpen ? <ChevronDown aria-hidden="true" className="size-4 shrink-0" /> : <ChevronRight aria-hidden="true" className="size-4 shrink-0" />}
                      {l.label}
                      <span className="sr-only">{isOpen ? ", open" : ", closed"}</span>
                    </button>
                  </th>
                  <td className={cn(td, "tabular-nums")}>{fmtValue(a, l.baseline)} → <b>{fmtValue(a, l.consolidated)}</b> <span className="text-[11px] text-muted-foreground">(weighted by country share)</span></td>
                  <td className={td}>{l.changedCount} of {l.countries.length}</td>
                  {showStatus && (
                    <td className={td}>
                      <span className="flex flex-wrap gap-1">
                        {accepted > 0 && <Pill tone="ok">{accepted} accepted</Pill>}
                        {rejected > 0 && <Pill tone="bad">{rejected} rejected</Pill>}
                        {pending > 0 && <Pill tone="neutral">{pending} pending</Pill>}
                      </span>
                    </td>
                  )}
                  <td className={cn(td, "text-right font-semibold tabular-nums", l.effect < 0 ? "text-red-700" : "text-emerald-700")}>{fmtImpact(l.effect)}</td>
                </tr>
                {isOpen && l.countries.map((k) => (
                  <tr key={k.code} className={cn(!k.changed && "text-muted-foreground")}>
                    <th scope="row" className={cn(td, "pl-9 text-left font-normal")}>{k.name} <span className="text-[11px] text-muted-foreground">({Math.round(k.weight * 100)}% share)</span></th>
                    <td className={cn(td, "tabular-nums")}>{k.changed ? <>{fmtValue(a, k.baseline)} → <b className="text-foreground">{fmtValue(a, k.value)}</b></> : "No change"}</td>
                    <td className={cn(td, "max-w-[280px] text-xs")}>{k.changed ? (k.evidence || <Pill tone="bad">Evidence missing</Pill>) : ""}</td>
                    {showStatus && <td className={td}>{k.changed ? <Pill tone={k.review === "accepted" ? "ok" : k.review === "rejected" ? "bad" : "neutral"}>{k.review === "accepted" ? "Accepted" : k.review === "rejected" ? "Rejected" : "Pending"}</Pill> : null}</td>}
                    <td className={cn(td, "text-right tabular-nums", k.changed && (k.impact < 0 ? "text-red-700" : "text-emerald-700"))}>{k.changed ? fmtImpact(k.impact) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            );
          })}
          <tfoot className="border-t bg-muted/30">
            <tr>
              <td className={cn(td, "font-semibold")} colSpan={showStatus ? 4 : 3}>Estimated effect on 2031 net sales</td>
              <td className={cn(td, "text-right font-semibold tabular-nums")}>{fmtImpact(total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      {mismatches.length === 0 && shares.ok ? (
        <p role="status" className="flex items-center gap-1.5 text-xs text-emerald-800"><CheckCircle2 aria-hidden="true" className="size-3.5" /> The country detail adds up to the summary, and country shares add to 100%.</p>
      ) : (
        <Notice tone="warning" title={shares.ok ? "The summary and the country detail do not match" : `Country shares add to ${Math.round(shares.sum * 100)}%, not 100%`}>
          {shares.ok ? `Check ${mismatches.map((m) => m.label).join(", ")}. The summary should equal the sum of the countries.` : "The shares used to weight countries must add to 100% before the global view can be trusted. Correct the shares, then check again."}
        </Notice>
      )}
    </div>
  );
}
