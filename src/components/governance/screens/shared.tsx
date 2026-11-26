"use client";

import * as React from "react";
import { CheckCircle2, ChevronDown, ChevronRight, CircleDashed, Play, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { YEARS } from "@/lib/forecast-data";
import {
  ASSUMPTIONS,
  ASSUMPTION_MAP,
  COUNTRIES,
  COUNTRY_MAP,
  QA_CHECKS,
  fmtImpact,
  fmtValue,
  impactOf,
  type AssumptionGroup,
} from "@/lib/governance/assumptions";
import { scenarioOptions, type GovCase } from "@/lib/governance/engine";
import { changedRows, projectedNetSales, type CheckResult } from "@/lib/governance/step-rules";
import { Waterfall, type WaterfallItem } from "./charts";
import { Paperclip, Sparkles, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { Pill, SectionLabel, TextInput, useTask } from "./kit";
import { inputClass } from "@/components/forecast/section";

const th = "px-2.5 py-2 text-left text-[11px] font-semibold text-muted-foreground";
const td = "px-2.5 py-2 align-top text-sm";

const GROUP_ORDER: AssumptionGroup[] = ["Market", "Pricing & GTN", "Share & uptake", "Launch & supply"];

/** Current version, each pending change, and the proposed version, for a bridge chart. */
export function bridgeItems(c: GovCase): WaterfallItem[] {
  const items: WaterfallItem[] = [{ label: `V${c.version || 1} (current)`, value: c.netSales, kind: "total" }];
  for (const [id, d] of Object.entries(c.draft)) {
    const a = ASSUMPTION_MAP[id];
    items.push({ label: `Global · ${a.label}`, value: impactOf(a, c.assumptions[id], d.value), kind: "delta" });
  }
  for (const r of changedRows(c)) {
    if (c.review[r.country]?.[r.id]?.status === "rejected") continue;
    const a = ASSUMPTION_MAP[r.id];
    items.push({ label: `${r.country} · ${a.label}`, value: impactOf(a, c.assumptions[r.id], r.prop.value, COUNTRY_MAP[r.country].weight), kind: "delta" });
  }
  items.push({ label: `V${(c.version || 1) + 1} (proposed)`, value: projectedNetSales(c), kind: "total" });
  return items;
}

export function BridgeChart({ c, title = "Effect on 2031 net sales (USD m)" }: { c: GovCase; title?: string }) {
  const items = bridgeItems(c);
  return (
    <div className="space-y-2">
      <SectionLabel>{title}</SectionLabel>
      {items.length > 2 ? <div className="rounded-lg border p-3"><Waterfall items={items} /></div> : <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">No changes yet, so no effect on net sales.</p>}
    </div>
  );
}

/** AI-generated summary of the proposed change, with confidence, sources and a human accept step. */
export function AiSummary({ c, stepId }: { c: GovCase; stepId: string }) {
  const t = useTask(c, stepId);
  const degraded = c.ai === "degraded";
  const rows = changedRows(c);
  const drivers = bridgeItems(c).filter((i) => i.kind === "delta").sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  const proposed = projectedNetSales(c);
  const missing = rows.filter((r) => !r.prop.evidence.trim()).length;
  const confidence = missing > 0 ? "Low" : rows.length > 4 || drivers.length > 6 ? "Medium" : "High";
  const accepted = t.val("aiAccepted", false);
  const text = drivers.length === 0
    ? "No changes are proposed in this cycle, so net sales are unchanged."
    : `2031 net sales for V${(c.version || 1) + 1} are projected at $${proposed.toFixed(1)}M, ${fmtImpact(Math.round((proposed - c.netSales) * 10) / 10)} against V${c.version || 1}. The largest drivers are ${drivers[0].label} (${fmtImpact(drivers[0].value)})${drivers[1] ? ` and ${drivers[1].label} (${fmtImpact(drivers[1].value)})` : ""}.`;
  const sources = rows.slice(0, 3).map((r) => r.prop.evidence).filter(Boolean);

  return (
    <div className={cn("space-y-2 rounded-lg border p-3", degraded ? "border-amber-300 bg-amber-50" : accepted ? "border-emerald-300 bg-emerald-50/50" : "border-dashed border-navy-300 bg-navy-50/50")}>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {degraded ? <TriangleAlert className="size-4 text-amber-700" /> : <Sparkles className="size-4 text-navy-500" />}
        <span className="font-semibold text-navy-900">AI-generated summary</span>
        <span className="text-muted-foreground">Athena summariser v0.3 (demo)</span>
        {degraded ? <Pill tone="warn">Stale: AI unavailable</Pill> : <span title="Confidence reflects evidence completeness and the number of changes"><Pill tone={confidence === "High" ? "ok" : confidence === "Medium" ? "warn" : "bad"}>Confidence: {confidence}</Pill></span>}
        {!degraded && (accepted ? <Pill tone="ok">Accepted by a reviewer</Pill> : <Pill tone="neutral">Review required</Pill>)}
      </div>
      <p className={cn("text-sm", degraded ? "text-muted-foreground" : "text-navy-900")}>{text}</p>
      {degraded && <p className="text-xs text-amber-900">The AI service is unavailable, so this is the last successful summary and may be out of date. Manual review is unaffected.</p>}
      {sources.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
          Sources:
          {sources.map((s) => <span key={s} className="max-w-[260px] truncate rounded-full border bg-card px-2 py-0.5" title={s}>{s}</span>)}
        </div>
      )}
      {!degraded && !accepted && t.canEdit && <Button size="xs" variant="outline" onClick={() => t.set("aiAccepted", true)}>Accept summary</Button>}
    </div>
  );
}

// ---------- Baseline (read-only current Source of Truth) ----------

export function BaselineTable({ c, title = "Current Source of Truth assumptions" }: { c: GovCase; title?: string }) {
  return (
    <div className="space-y-2">
      <SectionLabel>{title}</SectionLabel>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full">
          <thead className="border-b bg-muted/40"><tr><th className={th}>Assumption</th><th className={th}>Group</th><th className={cn(th, "text-right")}>V{c.version || 1} value</th><th className={th}>Country-specific overrides</th></tr></thead>
          <tbody className="divide-y">
            {ASSUMPTIONS.map((a) => {
              const over = Object.entries(c.overrides).filter(([, m]) => m[a.id] !== undefined);
              return (
                <tr key={a.id}>
                  <td className={td}>{a.label}</td>
                  <td className={cn(td, "text-xs text-muted-foreground")}>{a.group}</td>
                  <td className={cn(td, "text-right font-medium tabular-nums")}>{fmtValue(a, c.assumptions[a.id])}</td>
                  <td className={cn(td, "text-xs text-muted-foreground")}>{over.length ? over.map(([k, m]) => `${k}: ${fmtValue(a, m[a.id])}`).join(" · ") : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------- CoE global editor (I4, B4) ----------

export function GlobalEditTable({ c, stepId }: { c: GovCase; stepId: "I4" | "B4" }) {
  const t = useTask(c, stepId);
  // Progressive granularity: start with the global value, open a changed assumption to see where it lands by country.
  const [open, setOpen] = React.useState<ReadonlySet<string>>(new Set());
  const toggleOpen = (id: string) => setOpen((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const total = Object.entries(c.draft).reduce((s, [id, d]) => s + impactOf(ASSUMPTION_MAP[id], c.assumptions[id], d.value), 0);
  return (
    <div className="space-y-2">
      <SectionLabel>Global assumptions: change what has moved</SectionLabel>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full">
          <thead className="border-b bg-muted/40"><tr><th className={th}>Assumption</th><th className={cn(th, "text-right")}>Current</th><th className={th}>Revised</th><th className={th}>Reason for change</th><th className={cn(th, "text-right")}>2031 net sales</th></tr></thead>
          <tbody className="divide-y">
            {GROUP_ORDER.flatMap((g) => ASSUMPTIONS.filter((a) => a.group === g)).map((a) => {
              const d = c.draft[a.id];
              const isOpen = !!d && open.has(a.id);
              const globalEffect = d ? impactOf(a, c.assumptions[a.id], d.value) : 0;
              return (
                <React.Fragment key={a.id}>
                <tr className={d ? "bg-gold-50/50" : undefined}>
                  <td className={td}>
                    {d ? (
                      <button type="button" aria-expanded={isOpen} aria-controls={`by-country-${a.id}`} onClick={() => toggleOpen(a.id)} className="flex items-center gap-1.5 text-left font-medium hover:text-navy-600 focus-visible:outline-2">
                        {isOpen ? <ChevronDown aria-hidden="true" className="size-4 shrink-0" /> : <ChevronRight aria-hidden="true" className="size-4 shrink-0" />}
                        {a.label}
                        <span className="sr-only">{isOpen ? ", showing countries" : ", countries hidden. Open to see the effect by country"}</span>
                      </button>
                    ) : a.label}
                    <span className={cn("block text-[11px] text-muted-foreground", d && "pl-5")}>{a.hint}</span>
                  </td>
                  <td className={cn(td, "text-right tabular-nums")}>{fmtValue(a, c.assumptions[a.id])}</td>
                  <td className={td}>
                    <input
                      className={cn(inputClass, "w-24")}
                      type="number"
                      aria-label={`${a.label}: new global value`}
                      step={a.step}
                      disabled={!t.canEdit}
                      value={d?.value ?? c.assumptions[a.id]}
                      onChange={(e) => e.target.value !== "" && t.setDraft(c.forecastId, a.id, Number(e.target.value))}
                    />
                  </td>
                  <td className={td}>
                    {d ? <input className={inputClass} disabled={!t.canEdit} placeholder="Why did this change?" value={d.note} onChange={(e) => t.setDraft(c.forecastId, a.id, d.value, e.target.value)} /> : <span className="text-xs text-muted-foreground">—</span>}
                  </td>
                  <td className={cn(td, "text-right tabular-nums", d && (globalEffect < 0 ? "text-red-700" : "text-emerald-700"))}>{d ? fmtImpact(globalEffect) : "—"}</td>
                </tr>
                {isOpen && (
                  <>
                    {COUNTRIES.map((k) => {
                      const eff = impactOf(a, c.assumptions[a.id], d.value, k.weight);
                      return (
                        <tr key={k.code} id={k.code === COUNTRIES[0].code ? `by-country-${a.id}` : undefined} className="text-muted-foreground">
                          <th scope="row" className={cn(td, "pl-9 text-left font-normal")}>{k.name} <span className="text-[11px]">({Math.round(k.weight * 100)}% share)</span></th>
                          <td className={cn(td, "text-right tabular-nums")}>{fmtValue(a, c.assumptions[a.id])}</td>
                          <td className={cn(td, "tabular-nums")}>{fmtValue(a, d.value)}</td>
                          <td className={cn(td, "text-xs")}>Spread by country share. A country can override this after L-3.</td>
                          <td className={cn(td, "text-right tabular-nums")}>{fmtImpact(eff)}</td>
                        </tr>
                      );
                    })}
                    <tr>
                      <td className={cn(td, "pl-9 text-xs")} colSpan={4}>
                        {Math.abs(COUNTRIES.reduce((sum, k) => sum + impactOf(a, c.assumptions[a.id], d.value, k.weight), 0) - globalEffect) <= 0.15
                          ? <span role="status" className="flex items-center gap-1.5 text-emerald-800"><CheckCircle2 aria-hidden="true" className="size-3.5" /> The countries add up to the global effect.</span>
                          : <span role="alert" className="text-red-800">The countries do not add up to the global effect. Check the country shares.</span>}
                      </td>
                      <td className={cn(td, "text-right text-xs font-semibold tabular-nums")}>{fmtImpact(globalEffect)}</td>
                    </tr>
                  </>
                )}
                </React.Fragment>
              );
            })}
          </tbody>
          <tfoot className="border-t bg-muted/30"><tr><td className={cn(td, "font-semibold")} colSpan={4}>Estimated effect on 2031 net sales</td><td className={cn(td, "text-right font-semibold tabular-nums")}>{fmtImpact(Math.round(total * 10) / 10)}</td></tr></tfoot>
        </table>
      </div>
    </div>
  );
}

// ---------- Country shared file (A7) ----------

export function CountryEditor({ c }: { c: GovCase }) {
  const t = useTask(c, "A8");
  const notified = c.countries;
  const [picked, setCountry] = React.useState<string>(notified[0] ?? "");
  const country = notified.includes(picked) ? picked : notified[0] ?? "";
  const def = COUNTRY_MAP[country];
  const props = c.proposals[country] ?? {};
  const editable = t.canEdit;
  const total = Object.entries(props).reduce((s, [id, p]) => s + impactOf(ASSUMPTION_MAP[id], c.assumptions[id], p.value, def.weight), 0);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Country">
        {notified.map((k) => {
          const n = changedRows(c, k).length;
          return (
            <button key={k} role="tab" aria-selected={country === k} type="button" onClick={() => setCountry(k)} className={cn("rounded-lg border px-3 py-1.5 text-xs font-medium", country === k ? "border-navy-500 bg-navy-50 text-navy-900" : "bg-card text-muted-foreground hover:border-navy-300")}>
              {COUNTRY_MAP[k].name} {n > 0 && <span className="ml-1 rounded-full bg-gold-200 px-1.5 text-[10px] font-semibold text-gold-900">{n}</span>}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        Shared file for {def.name} (Editor Lead {def.lead}). Changes save automatically; every change needs evidence. Weight in the global forecast: {Math.round(def.weight * 100)}%.
      </p>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full">
          <thead className="border-b bg-muted/40"><tr><th className={th}>Assumption</th><th className={cn(th, "text-right")}>Global baseline</th><th className={th}>{def.name} proposal</th><th className={th}>Evidence</th><th className={cn(th, "text-right")}>Net sales effect</th></tr></thead>
          <tbody className="divide-y">
            {ASSUMPTIONS.map((a) => {
              const p = props[a.id];
              const changed = p && p.value !== c.assumptions[a.id];
              const review = c.review[country]?.[a.id];
              return (
                <tr key={a.id} className={changed ? "bg-gold-50/50" : undefined}>
                  <td className={td}>{a.label}{review?.status === "rejected" && <span className="mt-1 block text-[11px] font-medium text-red-700">Rejected by Region: {review.comment}</span>}</td>
                  <td className={cn(td, "text-right tabular-nums text-muted-foreground")}>{fmtValue(a, c.assumptions[a.id])}</td>
                  <td className={td}>
                    <input
                      className={cn(inputClass, "w-24")}
                      type="number"
                      aria-label={`${a.label}: proposed value`}
                      step={a.step}
                      disabled={!editable}
                      value={p?.value ?? c.assumptions[a.id]}
                      onChange={(e) => e.target.value !== "" && t.setProposal(c.forecastId, country, a.id, Number(e.target.value))}
                    />
                  </td>
                  <td className={td}>
                    {changed || p ? (
                      <div className="flex gap-1.5">
                        <input className={cn(inputClass, !p?.evidence && "border-amber-400")} disabled={!editable} placeholder="Source, document or data (required)" value={p?.evidence ?? ""} onChange={(e) => t.setProposal(c.forecastId, country, a.id, p?.value ?? c.assumptions[a.id], e.target.value)} />
                        <button type="button" disabled={!editable} title="Attach a document" onClick={() => t.setProposal(c.forecastId, country, a.id, p?.value ?? c.assumptions[a.id], `${p?.evidence ? p.evidence + " · " : ""}attached: ${a.id}_${country}.pdf`)} className="flex size-9 shrink-0 items-center justify-center rounded-lg border text-muted-foreground hover:bg-muted disabled:opacity-50"><Paperclip className="size-4" /></button>
                      </div>
                    ) : <span className="text-xs text-muted-foreground">No change</span>}
                  </td>
                  <td className={cn(td, "text-right tabular-nums", changed && (impactOf(a, c.assumptions[a.id], p.value, def.weight) < 0 ? "text-red-700" : "text-emerald-700"))}>{changed ? fmtImpact(impactOf(a, c.assumptions[a.id], p.value, def.weight)) : "—"}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="border-t bg-muted/30"><tr><td className={cn(td, "font-semibold")} colSpan={4}>{def.name}: estimated effect on global 2031 net sales</td><td className={cn(td, "text-right font-semibold tabular-nums")}>{fmtImpact(Math.round(total * 10) / 10)}</td></tr></tfoot>
        </table>
      </div>
    </div>
  );
}

/** A5a: versions and scenarios can be compared at any time before submission. */
export function VersionCompare({ c }: { c: GovCase }) {
  const last = c.versions[c.versions.length - 1];
  const prev = c.versions[c.versions.length - 2];
  const projected = projectedNetSales(c);
  if (!last) return null;
  return (
    <details className="rounded-lg border bg-card p-3">
      <summary className="cursor-pointer text-sm font-semibold text-navy-900">Compare versions and scenarios</summary>
      <p className="mt-1 text-xs text-muted-foreground">Available to Country users at any point before submission. 2031 net sales, USD m.</p>
      <div className="mt-2 overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40"><tr><th className={th}>Scenario</th>{prev && <th className={cn(th, "text-right")}>V{prev.n}</th>}<th className={cn(th, "text-right")}>V{last.n} (baseline)</th><th className={cn(th, "text-right")}>With your changes</th></tr></thead>
          <tbody className="divide-y">
            {last.scenarios.map((sc) => {
              const before = prev?.scenarios.find((x) => x.id === sc.id)?.netSales;
              const mult = last.netSales ? sc.netSales / last.netSales : 1;
              return (
                <tr key={sc.id}>
                  <td className={td}>{sc.label}</td>
                  {prev && <td className={cn(td, "text-right tabular-nums text-muted-foreground")}>{before !== undefined ? before.toFixed(1) : "—"}</td>}
                  <td className={cn(td, "text-right tabular-nums")}>{sc.netSales.toFixed(1)}</td>
                  <td className={cn(td, "text-right font-medium tabular-nums")}>{(projected * mult).toFixed(1)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </details>
  );
}

// ---------- Read-only list of changes (A8, A10, A11) ----------

export function ChangesTable({ c, showStatus }: { c: GovCase; showStatus?: boolean }) {
  const rows = changedRows(c);
  if (rows.length === 0) return <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">No country changes in this cycle.</p>;
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full">
        <thead className="border-b bg-muted/40"><tr><th className={th}>Country</th><th className={th}>Assumption</th><th className={th}>Baseline → proposed</th><th className={th}>Evidence</th>{showStatus && <th className={th}>Region review</th>}<th className={cn(th, "text-right")}>Net sales effect</th></tr></thead>
        <tbody className="divide-y">
          {rows.map((r) => {
            const a = ASSUMPTION_MAP[r.id];
            const rv = c.review[r.country]?.[r.id];
            const imp = impactOf(a, c.assumptions[r.id], r.prop.value, COUNTRY_MAP[r.country].weight);
            return (
              <tr key={`${r.country}-${r.id}`}>
                <td className={td}>{COUNTRY_MAP[r.country].name}</td>
                <td className={td}>{a.label}</td>
                <td className={cn(td, "tabular-nums")}>{fmtValue(a, c.assumptions[r.id])} → <b>{fmtValue(a, r.prop.value)}</b></td>
                <td className={cn(td, "max-w-[280px] text-xs text-muted-foreground")}>{r.prop.evidence || <Pill tone="bad">Missing</Pill>}</td>
                {showStatus && <td className={td}>{rv ? <Pill tone={rv.status === "accepted" ? "ok" : "bad"}>{rv.status === "accepted" ? "Accepted" : "Rejected"}</Pill> : <Pill tone="neutral">Pending</Pill>}</td>}
                <td className={cn(td, "text-right tabular-nums", imp < 0 ? "text-red-700" : "text-emerald-700")}>{fmtImpact(imp)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ---------- Region review (A9) ----------

export function ReviewTable({ c }: { c: GovCase }) {
  const t = useTask(c, "A9");
  const rows = changedRows(c);
  if (rows.length === 0) return <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Nothing has been pushed for review.</p>;
  return (
    <div className="space-y-3">
      {c.countries.map((k) => {
        const mine = rows.filter((r) => r.country === k);
        if (mine.length === 0) return null;
        return (
          <div key={k} className="rounded-lg border">
            <div className="flex items-center justify-between border-b bg-muted/40 px-3 py-2 text-xs font-semibold text-navy-900">
              {COUNTRY_MAP[k].name} <span className="font-normal text-muted-foreground">submitted by {COUNTRY_MAP[k].lead}&apos;s team · {mine.length} change{mine.length > 1 ? "s" : ""}</span>
            </div>
            <ul className="divide-y">
              {mine.map((r) => {
                const a = ASSUMPTION_MAP[r.id];
                const rv = c.review[k]?.[r.id];
                const imp = impactOf(a, c.assumptions[r.id], r.prop.value, COUNTRY_MAP[k].weight);
                return (
                  <li key={r.id} className="grid gap-3 px-3 py-3 md:grid-cols-[1.2fr_1fr_auto]">
                    <div>
                      <p className="text-sm font-medium text-navy-900">{a.label}</p>
                      <p className="mt-0.5 text-sm tabular-nums">{fmtValue(a, c.assumptions[r.id])} → <b>{fmtValue(a, r.prop.value)}</b> <span className={cn("ml-1 text-xs", imp < 0 ? "text-red-700" : "text-emerald-700")}>{fmtImpact(imp)} on 2031 net sales</span></p>
                      <p className="mt-1 text-xs text-muted-foreground"><b className="text-navy-800">Evidence:</b> {r.prop.evidence}</p>
                    </div>
                    <input className={inputClass} placeholder={rv?.status === "rejected" ? "Reason (required)" : "Comment (optional)"} value={rv?.comment ?? ""} disabled={!rv || !t.canEdit} onChange={(e) => rv && t.setReview(c.forecastId, k, r.id, rv.status, e.target.value)} />
                    <div className="flex gap-1.5">
                      <Button size="sm" variant={rv?.status === "accepted" ? "default" : "outline"} onClick={() => t.setReview(c.forecastId, k, r.id, "accepted", rv?.comment ?? "")}><CheckCircle2 /> Accept</Button>
                      <Button size="sm" variant={rv?.status === "rejected" ? "destructive" : "outline"} onClick={() => t.setReview(c.forecastId, k, r.id, "rejected", rv?.comment ?? "")}><XCircle /> Reject</Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

// ---------- QA checks (B5, A10) ----------

export function ChecksPanel({ c, stepId }: { c: GovCase; stepId: "B5" | "A10" }) {
  const t = useTask(c, stepId);
  const list = QA_CHECKS[stepId === "B5" ? "model" : "consolidation"];
  const results = t.val<Record<string, CheckResult> | undefined>("results", undefined);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <SectionLabel>Technical QA checks</SectionLabel>
        <Button size="sm" variant="outline" disabled={!t.canEdit} onClick={() => t.runChecks(c.forecastId, stepId)}><Play /> {results ? "Re-run checks" : "Run checks"}</Button>
      </div>
      <ul className="divide-y rounded-lg border">
        {list.map((chk) => {
          const r = results?.[chk.id];
          return (
            <li key={chk.id} className="flex items-start gap-3 px-3 py-2.5 text-sm">
              {!r ? <CircleDashed className="mt-0.5 size-4 text-muted-foreground" /> : r.pass ? <CheckCircle2 className="mt-0.5 size-4 text-emerald-600" /> : <XCircle className="mt-0.5 size-4 text-red-600" />}
              <div className="flex-1">
                <p className="text-navy-900">{chk.label}</p>
                {r && <p className={cn("text-xs", r.pass ? "text-muted-foreground" : "text-red-700")}>{r.detail}</p>}
              </div>
              {r ? <Pill tone={r.pass ? "ok" : "bad"}>{r.pass ? "Pass" : "Fail"}</Pill> : <Pill tone="neutral">Not run</Pill>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ---------- Scenarios (I4 preview, I5 / B6 pick) ----------

/** Fan chart: P50 line with P25–P75 and P10–P90 probability bands (illustrative multipliers, not a model). */
export function RangeChart({ base, className }: { base: number; className?: string }) {
  const ramp = [0.12, 0.3, 0.52, 0.74, 0.9, 1];
  const w = 420, h = 170, pad = 22, padR = 84;
  const max = base * 1.25;
  const x = (i: number) => pad + (i * (w - pad - padR)) / (YEARS.length - 1);
  const y = (v: number) => h - pad - (v / max) * (h - pad * 2);
  const series = (m: number) => ramp.map((r, i) => `${x(i)},${y(base * m * r)}`);
  const band = (lo: number, hi: number) => [...series(hi), ...series(lo).reverse()].join(" ");
  return (
    <div className={className}>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Fan chart of net sales by year: P50 with P25 to P75 and P10 to P90 bands">
        <polygon points={band(0.82, 1.18)} fill="#084ab51f" />
        <polygon points={band(0.91, 1.09)} fill="#084ab52e" />
        <polyline points={series(1).join(" ")} fill="none" stroke="#084ab5" strokeWidth="2.5" />
        {YEARS.map((yr, i) => <text key={yr} x={x(i)} y={h - 6} textAnchor="middle" fontSize="12" fill="#5f6169">{yr}</text>)}
        <text x={x(5) + 6} y={y(base * 1.18)} fontSize="12" dominantBaseline="middle" fill="#00307a">P90 ${Math.round(base * 1.18)}M</text>
        <text x={x(5) + 6} y={y(base)} fontSize="12" fontWeight="600" dominantBaseline="middle" fill="#084ab5">P50 ${Math.round(base)}M</text>
        <text x={x(5) + 6} y={y(base * 0.82)} fontSize="12" dominantBaseline="middle" fill="#00307a">P10 ${Math.round(base * 0.82)}M</text>
      </svg>
      <p className="mt-1 text-[11px] text-muted-foreground">Darker band P25–P75, lighter band P10–P90. Illustrative ranges.</p>
    </div>
  );
}

export function ScenarioPicker({ c, stepId, base }: { c: GovCase; stepId: "I5" | "B6"; base: number }) {
  const t = useTask(c, stepId);
  const picked = t.val<string[]>("scenarios", []);
  const toggle = (id: string) => {
    if (picked.includes(id)) t.set("scenarios", picked.filter((x) => x !== id));
    else if (picked.length < 3) t.set("scenarios", [...picked, id]);
  };
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <SectionLabel>Select three scenarios to carry forward</SectionLabel>
        <span className="text-xs text-muted-foreground">{picked.length} / 3 selected</span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {scenarioOptions(c).map((s) => {
          const on = picked.includes(s.id);
          return (
            <button key={s.id} type="button" aria-pressed={on} disabled={!t.canEdit} onClick={() => toggle(s.id)} className={cn("rounded-lg border p-3 text-left transition-colors disabled:cursor-not-allowed", on ? "border-navy-500 bg-navy-50" : "bg-card hover:border-navy-300")}>
              <p className="text-sm font-semibold text-navy-900">{s.label}{s.personal && <span className="ml-1.5 rounded bg-violet-100 px-1 py-0.5 align-middle text-[10px] font-semibold text-violet-800">Personal</span>}</p>
              <p className="text-xs text-muted-foreground">{s.note}</p>
              <p className="mt-1.5 text-lg font-bold tabular-nums text-navy-800">${(Math.round(base * s.multiplier * 10) / 10).toFixed(0)}M <span className="text-[11px] font-normal text-muted-foreground">2031 net sales</span></p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function IdField({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-navy-800">{label}</span>
      <TextInput value={value} onChange={onChange} placeholder={placeholder} />
    </label>
  );
}

export { COUNTRIES };
