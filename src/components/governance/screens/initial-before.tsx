"use client";

import * as React from "react";
import { Database, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PLATFORMS, SOURCES } from "@/lib/governance/archetypes";
import { GAP_ITEMS, GAP_STATUSES, METHODS, PEOPLE, SCENARIOS, fmtImpact, fmtValue, ASSUMPTION_MAP, impactOf, QA_CHECKS } from "@/lib/governance/assumptions";
import { formatDay, type GovCase } from "@/lib/governance/engine";
import { projectedNetSales, scenarioNetSales } from "@/lib/governance/step-rules";
import { getForecast } from "@/lib/forecast-data";
import { AiSummary, BaselineTable, BridgeChart, GlobalEditTable, ChecksPanel, RangeChart, ScenarioPicker } from "./shared";
import { ScenarioLines, YearTable } from "./charts";
import { ChipSelect, Facts, Field, Pill, ScreenFrame, SectionLabel, SelectInput, TextArea, TextInput, useEditable, useTask } from "./kit";
import { cn } from "@/lib/utils";
import { inputClass } from "@/components/forecast/section";

type P = { c: GovCase };

// ---------- I1: create-FC request ----------

function IdSelect({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { id: string; label: string }[] }) {
  const edit = useEditable();
  return (
    <select className={inputClass} disabled={!edit} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Select…</option>
      {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
    </select>
  );
}

export function CreateRequestScreen({ c }: P) {
  const t = useTask(c, "I1");
  const f = getForecast(c.forecastId);
  return (
    <ScreenFrame c={c} stepId="I1" title="Create-forecast request" intro="A CCO team member sets the scope of the new forecast. The Owner and CoE take it from here.">
      <Facts items={[{ label: "Product", value: f?.product ?? "—" }, { label: "Molecule", value: f?.molecule ?? "—" }, { label: "Indication", value: f?.indication ?? "—" }, { label: "Therapy area", value: f?.therapyArea ?? "—" }]} />
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="CCO Platform" required><IdSelect value={t.val("platform", "")} onChange={(v) => t.set("platform", v)} options={PLATFORMS} /></Field>
        <Field label="Product Source" required hint="In-house or BD"><IdSelect value={t.val("source", "")} onChange={(v) => t.set("source", v)} options={SOURCES} /></Field>
        <Field label="Target launch"><TextInput value={t.val("launch", f?.launch ?? "")} onChange={(v) => t.set("launch", v)} /></Field>
      </div>
      <div className="grid gap-4 md:grid-cols-[1fr_2fr]">
        <Field label="Requested by"><TextInput value={t.val("requester", "")} onChange={(v) => t.set("requester", v)} placeholder="CCO team member" /></Field>
        {t.val<string>("platform", "") === "generics-ai" && t.val<string>("source", "") === "bd" && (
          <label className="flex items-start gap-2 self-end rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            <input type="checkbox" className="mt-1" disabled={!t.canEdit} checked={t.val("regional", false)} onChange={(e) => t.set("regional", e.target.checked)} />
            Regional project: the Region is the Forecast Owner instead of Global (exception for regional Generics and AI BD projects).
          </label>
        )}
      </div>
      <Field label="Geographies in scope" required>
        <ChipSelect options={["Germany", "France", "Italy", "Spain", "UK", "Nordics", "Canada"].map((g) => ({ id: g, label: g }))} value={t.val<string[]>("scope", [])} onChange={(v) => t.set("scope", v)} />
      </Field>
      <Field label="Business rationale" required hint="Why this forecast is needed and what decision it supports."><TextArea value={t.val("rationale", "")} onChange={(v) => t.set("rationale", v)} /></Field>
    </ScreenFrame>
  );
}

// ---------- I2: assign roles ----------

export function AssignRolesScreen({ c }: P) {
  const t = useTask(c, "I2");
  return (
    <ScreenFrame c={c} stepId="I2" title="Assign Owner and Co-owner" intro="The CCO names the Forecast Owner (a role held by one or more people) and the CoE Co-owner who will generate and update the forecast, with a back-up." noteLabel="Assignment note">
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Forecast Owner" required><SelectInput value={t.val("owner", "")} onChange={(v) => t.set("owner", v)} options={PEOPLE.owners} /></Field>
        <Field label="Co-owner (primary, CoE)" required><SelectInput value={t.val("coowner", "")} onChange={(v) => t.set("coowner", v)} options={PEOPLE.coe} /></Field>
        <Field label="Back-up Co-owner"><SelectInput value={t.val("backup", "")} onChange={(v) => t.set("backup", v)} options={PEOPLE.coe.filter((p) => p !== t.val("coowner", ""))} /></Field>
      </div>
      <div className="rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground">
        These people will hold the <b>Forecast Owner</b> and <b>CoE / Co-owners</b> roles for this forecast. The Assumption Owner &amp; Reviewer role is held by Global until L-3.
      </div>
    </ScreenFrame>
  );
}

// ---------- I3: assess gaps ----------

export function AssessGapsScreen({ c }: P) {
  const t = useTask(c, "I3");
  return (
    <ScreenFrame c={c} stepId="I3" title="Assess data gaps and choose a method" intro="The CoE checks what evidence exists before involving SMEs, and picks the forecasting method.">
      <div className="space-y-2">
        <SectionLabel>Data and evidence</SectionLabel>
        <ul className="divide-y rounded-lg border">
          {GAP_ITEMS.map((g) => {
            const v = t.val<string>(`gap_${g.id}`, "");
            return (
              <li key={g.id} className="grid items-center gap-2 px-3 py-2.5 md:grid-cols-[1fr_220px_auto]">
                <span className="text-sm text-navy-900">{g.label}</span>
                <SelectInput value={v} onChange={(x) => t.set(`gap_${g.id}`, x)} options={GAP_STATUSES} />
                {v ? <Pill tone={v === "Available" ? "ok" : v.includes("SME") ? "warn" : "bad"}>{v === "Available" ? "OK" : v.includes("SME") ? "SME" : "Gap"}</Pill> : <Pill tone="neutral">Not set</Pill>}
              </li>
            );
          })}
        </ul>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Forecasting method" required><SelectInput value={t.val("method", "")} onChange={(v) => t.set("method", v)} options={METHODS} /></Field>
        <Field label="Notes"><TextInput value={t.val("notes", "")} onChange={(v) => t.set("notes", v)} placeholder="Analog choice, data sources…" /></Field>
      </div>
    </ScreenFrame>
  );
}

// ---------- I4: generate FC ----------

export function GenerateScreen({ c }: P) {
  const t = useTask(c, "I4");
  const generated = t.val("generated", false);
  return (
    <ScreenFrame c={c} stepId="I4" title="Generate the forecast" intro="Build the forecast ranges from the assumptions, run technical QA, and call in SMEs if needed.">
      <Facts items={[{ label: "Method", value: String(c.inputs.I3?.method ?? "—") }, { label: "SME input", value: String(c.inputs.I3?.gap_competitor ?? "").includes("SME") ? "Needed" : "Not needed" }, { label: "Status", value: generated ? <Pill tone="ok">Generated</Pill> : <Pill tone="neutral">Not generated</Pill> }, { label: "2031 base net sales", value: generated ? `$${c.netSales.toFixed(0)}M` : "—" }]} />
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-2">
          <div className="flex items-center justify-between"><SectionLabel>Forecast range, net sales (USD m)</SectionLabel>
            <Button size="sm" disabled={!t.canEdit} onClick={() => t.set("generated", true)}>{generated ? "Regenerate" : "Generate forecast"}</Button></div>
          {generated ? <div className="space-y-3"><div className="rounded-lg border p-3"><RangeChart base={c.netSales} /></div><YearTable base={c.netSales} /></div> : <div className="flex h-40 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">Generate the forecast to see the P10 / P50 / P90 fan chart.</div>}
        </div>
        <div className="space-y-2">
          <SectionLabel>Technical QA</SectionLabel>
          <ul className="space-y-2 rounded-lg border p-3">
            {QA_CHECKS.model.map((q) => (
              <li key={q.id}><label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" disabled={!t.canEdit} checked={t.val(`qa_${q.id}`, false)} onChange={(e) => t.set(`qa_${q.id}`, e.target.checked)} /> {q.label}</label></li>
            ))}
            <li><label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" disabled={!t.canEdit} checked={t.val("smes", false)} onChange={(e) => t.set("smes", e.target.checked)} /> SMEs consulted where needed</label></li>
          </ul>
        </div>
      </div>
      <BaselineTable c={c} title="Assumptions used" />
    </ScreenFrame>
  );
}

// ---------- I5 / B6: owner review ----------

export function OwnerReviewScreen({ c, stepId }: P & { stepId: "I5" | "B6" }) {
  const t = useTask(c, stepId);
  const base = stepId === "B6" ? projectedNetSales(c) : c.netSales;
  const [region, setRegion] = React.useState("Western & Central Europe");
  const [ask, setAsk] = React.useState("");
  const draft = Object.entries(c.draft);
  return (
    <ScreenFrame c={c} stepId={stepId} title="Owner review" intro={stepId === "B6" ? "Review what the CoE changed, check the re-run scenarios, and pick the three to carry forward. Region input is optional and case by case." : "Review the generated forecast for strategic fit and pick the three scenarios to carry forward."}>
      <Facts items={[{ label: stepId === "B6" ? `Proposed V${c.version + 1}` : "Draft V1", value: `$${base.toFixed(1)}M` }, { label: stepId === "B6" ? `Current V${c.version}` : "Method", value: stepId === "B6" ? `$${c.netSales.toFixed(1)}M` : String(c.inputs.I3?.method ?? "—") }, { label: "Changes", value: stepId === "B6" ? draft.length : "—" }, { label: "Strategic fit", value: t.val("fit", "—") }]} />
      {stepId === "B6" && <AiSummary c={c} stepId="B6" />}
      {stepId === "B6" && draft.length > 0 && (
        <div className="space-y-2"><SectionLabel>Changes from the CoE</SectionLabel>
          <ul className="divide-y rounded-lg border text-sm">{draft.map(([id, d]) => { const a = ASSUMPTION_MAP[id]; const imp = impactOf(a, c.assumptions[id], d.value); return <li key={id} className="flex flex-wrap items-center gap-2 px-3 py-2"><span className="flex-1">{a.label}: {fmtValue(a, c.assumptions[id])} → <b>{fmtValue(a, d.value)}</b><span className="block text-xs text-muted-foreground">{d.note}</span></span><span className={cn("text-xs font-medium tabular-nums", imp < 0 ? "text-red-700" : "text-emerald-700")}>{fmtImpact(imp)}</span></li>; })}</ul></div>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2"><SectionLabel>Range of the proposed version</SectionLabel><div className="rounded-lg border p-3"><RangeChart base={base} /></div></div>
        <div className="space-y-2"><SectionLabel>Your selected scenarios by year</SectionLabel><div className="rounded-lg border p-3"><ScenarioLines base={base} picked={t.val<string[]>("scenarios", [])} /></div></div>
      </div>
      <ScenarioPicker c={c} stepId={stepId} base={base} />
      <div className="grid gap-4 md:grid-cols-[220px_1fr]">
        <Field label="Strategic fit"><SelectInput value={t.val("fit", "")} onChange={(v) => t.set("fit", v)} options={["Strong fit", "Acceptable", "Weak fit"]} /></Field>
        <Field label="Comments"><TextInput value={t.val("comment", "")} onChange={(v) => t.set("comment", v)} placeholder="Anything the decision should record" /></Field>
      </div>
      {t.canEdit && (
        <details className="rounded-lg border bg-muted/30 p-3">
          <summary className="cursor-pointer text-xs font-semibold text-navy-800">Need Region&apos;s view first? Ask for input (case by case)</summary>
          <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end">
            <input className={inputClass} value={region} onChange={(e) => setRegion(e.target.value)} />
            <input className={inputClass} value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="What input is needed" />
            <Button variant="outline" onClick={() => { t.requestRegionInput(c.forecastId, getForecast(c.forecastId)?.product ?? c.forecastId, region, ask); setAsk(""); }}><Send /> Request</Button>
          </div>
          <p className="mt-1.5 text-[11px] text-muted-foreground">Logged in the case log. Region Assumption Input / Editor has no approval role.</p>
        </details>
      )}
    </ScreenFrame>
  );
}

// ---------- I6 / B7: owner decision ----------

export function OwnerDecisionScreen({ c, stepId }: P & { stepId: "I6" | "B7" }) {
  const t = useTask(c, stepId);
  const review = c.inputs[stepId === "I6" ? "I5" : "B6"] ?? {};
  const picked = (review.scenarios as string[] | undefined) ?? [];
  const base = stepId === "B7" ? projectedNetSales(c) : c.netSales;
  return (
    <ScreenFrame c={c} stepId={stepId} title="Owner decision" intro="Approve to mark this version final and push it to SANITY as the Source of Truth, or reject and send it back to the CoE with a reason." noteLabel="Decision rationale (required if you reject)">
      <Facts items={[{ label: stepId === "B7" ? `Proposed V${c.version + 1}` : "Version to push", value: `$${base.toFixed(1)}M` }, { label: "Strategic fit", value: String(review.fit ?? "—") }, { label: "Scenarios", value: picked.length }, { label: "Goes to", value: "SANITY (final only)" }]} />
      {stepId === "B7" && <AiSummary c={c} stepId="B7" />}
      {c.ai === "degraded" && (
        <label className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <input type="checkbox" className="mt-1" disabled={!t.canEdit} checked={t.val("ackDegraded", false)} onChange={(e) => t.set("ackDegraded", e.target.checked)} />
          I acknowledge this version was prepared while AI services were degraded.
        </label>
      )}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-2">
          <SectionLabel>Selected scenarios (2031 net sales)</SectionLabel>
          <ul className="divide-y rounded-lg border">
            {picked.map((id) => { const s = SCENARIOS.find((x) => x.id === id)!; return <li key={id} className="flex items-center justify-between px-3 py-2 text-sm"><span>{s.label}</span><b className="tabular-nums">${scenarioNetSales(base, id).toFixed(0)}M</b></li>; })}
            {picked.length === 0 && <li className="px-3 py-3 text-sm text-muted-foreground">No scenarios were selected.</li>}
          </ul>
          {review.comment ? <p className="text-xs text-muted-foreground">Review comment: {String(review.comment)}</p> : null}
        </div>
        <div className="rounded-lg border p-3"><RangeChart base={base} /></div>
      </div>
    </ScreenFrame>
  );
}

// ---------- B4: update FC (CoE) ----------

export function UpdateForecastScreen({ c }: P) {
  const req = c.inputs.B1 ?? {};
  return (
    <ScreenFrame c={c} stepId="B4" title="Update the forecast" intro="The Co-owner applies the update: change the global assumptions that moved and say why. The Owner is informed when you are done.">
      <div className="rounded-lg border bg-muted/30 p-3 text-sm"><b>Request:</b> {String(req.trigger ?? "—")} — <span className="text-muted-foreground">{String(req.detail ?? "")}</span></div>
      <GlobalEditTable c={c} stepId="B4" />
      <BridgeChart c={c} title="Effect of your changes on 2031 net sales (USD m)" />
    </ScreenFrame>
  );
}

// ---------- B5: technical QA ----------

export function ModelQaScreen({ c }: P) {
  const n = Object.keys(c.draft).length;
  return (
    <ScreenFrame c={c} stepId="B5" title="Technical QA" intro="Consolidate the update and re-run the scenarios, then run the QA checks. All must pass before the Owner reviews.">
      <Facts items={[{ label: "Changes to verify", value: n }, { label: "Projected net sales", value: `$${projectedNetSales(c).toFixed(1)}M` }, { label: "Current", value: `$${c.netSales.toFixed(1)}M` }, { label: "Scenarios", value: "Re-run" }]} />
      <ChecksPanel c={c} stepId="B5" />
    </ScreenFrame>
  );
}

// ---------- system steps: SANITY receipt ----------

export function ReceiptScreen({ c, stepId }: P & { stepId: "I7" | "B8" | "A12" }) {
  const v = c.versions[c.versions.length - 1];
  return (
    <ScreenFrame c={c} stepId={stepId} title="Published in Athena, archived in SANITY" intro="The final version is published in Athena as the Source of Truth, then archived in SANITY with its scenarios. Drafts and intermediate files stay in Athena. These steps run automatically." noFooter>
      {v ? (
        <>
          <Facts items={[{ label: "Version", value: `V${v.n}` }, { label: "2031 net sales", value: `$${v.netSales.toFixed(1)}M` }, { label: "Change vs previous", value: fmtImpact(v.delta) }, { label: "Pushed", value: formatDay(v.day) }]} />
          <div className="flex items-center gap-2 rounded-lg border bg-muted/30 p-3 text-sm"><Database className="size-4 text-muted-foreground" /> Becomes the read-only Source of Truth for the next update cycle. Scenarios (baseline, upside, downside) are stored in SANITY with the version.</div>
        </>
      ) : <p className="text-sm text-muted-foreground">No version pushed yet.</p>}
    </ScreenFrame>
  );
}
