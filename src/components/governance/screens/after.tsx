"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, Handshake, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ASSUMPTIONS, COUNTRIES, COUNTRY_MAP, PEOPLE, fmtImpact, impactOf } from "@/lib/governance/assumptions";
import { ACTOR_LABELS, formatDay, rolesOf, scenarioOption, type GovCase } from "@/lib/governance/engine";
import { changedRows, projectedNetSales } from "@/lib/governance/step-rules";
import { cn } from "@/lib/utils";
import { AiSummary, BaselineTable, BridgeChart, ChecksPanel, CountryEditor, ReviewTable, VersionCompare } from "./shared";
import { AssumptionRollup } from "./rollup";
import { ChipSelect, Facts, Field, Pill, ScreenFrame, SectionLabel, SelectInput, TextArea, TextInput, useTask } from "./kit";
import { inputClass } from "@/components/forecast/section";
import { TRIGGERS } from "@/lib/governance/assumptions";

type P = { c: GovCase };

// ---------- A1 / B1: update request ----------

export function RequestScreen({ c, stepId }: P & { stepId: "A1" | "B1" }) {
  const t = useTask(c, stepId);
  return (
    <ScreenFrame c={c} stepId={stepId} title="Forecast update request" intro="Yearly or on an event. Say what changed, which assumptions it touches and where the evidence is. Authorised stakeholders and Region can raise this; they cannot change the forecast.">
      <Facts items={[{ label: "Source of Truth", value: `V${c.version}` }, { label: "2031 net sales", value: `$${c.netSales.toFixed(1)}M` }, { label: "Lifecycle", value: c.lifecycle === "afterL3" ? "After L-3" : "Before L-3" }, { label: "Raised by", value: "You" }]} />
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="What triggered the update?" required><SelectInput value={t.val("trigger", "")} onChange={(v) => t.set("trigger", v)} options={TRIGGERS} /></Field>
        <Field label="Urgency"><SelectInput value={t.val("urgency", "Normal")} onChange={(v) => t.set("urgency", v)} options={["Normal", "High", "Urgent"]} /></Field>
      </div>
      <Field label="What changed?" required hint="One or two sentences the Owner can decide on."><TextArea value={t.val("detail", "")} onChange={(v) => t.set("detail", v)} placeholder="e.g. The regulatory launch milestone moved by two months." /></Field>
      <Field label="Assumptions that may be affected"><ChipSelect options={ASSUMPTIONS.map((a) => ({ id: a.id, label: a.label }))} value={t.val<string[]>("affected", [])} onChange={(v) => t.set("affected", v)} /></Field>
      <Field label="Supporting evidence"><TextInput value={t.val("evidence", "")} onChange={(v) => t.set("evidence", v)} placeholder="Document, source or link" /></Field>
    </ScreenFrame>
  );
}

// ---------- A2 / B2: Update? decision ----------

export function UpdateDecisionScreen({ c, stepId, requestStep }: P & { stepId: "A2" | "B2"; requestStep: "A1" | "B1" }) {
  const t = useTask(c, stepId);
  const req = c.inputs[requestStep] ?? {};
  return (
    <ScreenFrame c={c} stepId={stepId} title="Is an update needed?" intro="The Forecast Owner decides whether this request means the forecast must be updated. Either way the reason is recorded.">
      <div className="rounded-lg border bg-muted/30 p-4 text-sm">
        <SectionLabel>The request</SectionLabel>
        <p className="mt-2"><b>{String(req.trigger ?? "—")}</b> · urgency {String(req.urgency ?? "Normal")}</p>
        <p className="mt-1 text-muted-foreground">{String(req.detail ?? "No description")}</p>
        {Array.isArray(req.affected) && req.affected.length > 0 && <p className="mt-2 text-xs text-muted-foreground">Touches: {(req.affected as string[]).map((id) => ASSUMPTIONS.find((a) => a.id === id)?.label).join(", ")}</p>}
        {req.evidence ? <p className="mt-1 text-xs text-muted-foreground">Evidence: {String(req.evidence)}</p> : null}
      </div>
      <Field label="Justification for your decision" required hint="Recorded in the audit trail whether you update or confirm as is."><TextArea value={t.val("justification", "")} onChange={(v) => t.set("justification", v)} /></Field>
    </ScreenFrame>
  );
}

// ---------- A3 / B3: confirm as is ----------

export function ConfirmAsIsScreen({ c, stepId }: P & { stepId: "A3" | "B3" }) {
  return (
    <ScreenFrame c={c} stepId={stepId} title="Confirm the forecast as is" intro="No update is needed. The forecast stays at the current Source of Truth version and no new version is created; the reason is recorded." noteLabel="Reason for no update">
      <Facts items={[{ label: "Stays at", value: `V${c.version}` }, { label: "2031 net sales", value: `$${c.netSales.toFixed(1)}M` }]} />
    </ScreenFrame>
  );
}

// ---------- A4: central baseline ----------

export function BaselineScreen({ c }: P) {
  const last = c.versions[c.versions.length - 1];
  return (
    <ScreenFrame c={c} stepId="A4" title="Set the central baseline" intro="The CoE fixes the starting point for this cycle: the current Source of Truth. When you submit, Athena notifies the countries in scope automatically, creates the Editor Lead role and gives each Country team a local copy.">
      <Facts items={[{ label: "Baseline version", value: `V${c.version}` }, { label: "2031 net sales", value: `$${c.netSales.toFixed(1)}M` }, { label: "Pushed", value: last ? formatDay(last.day) : "—" }, { label: "Cycle", value: `#${c.cycle}` }]} />
      <BaselineTable c={c} />
    </ScreenFrame>
  );
}

// ---------- A5 / A6: Regional review and the Country input decision ----------

export function RegionalReviewScreen({ c }: P) {
  const t = useTask(c, "A5");
  return (
    <ScreenFrame c={c} stepId="A5" title="Regional review: assess the impact" intro="Region is the first point of contact for Countries. Assess what the update means for your markets before you decide whether Country input is needed.">
      <Facts items={[{ label: "Baseline version", value: `V${c.version}` }, { label: "2031 net sales", value: `$${c.netSales.toFixed(1)}M` }, { label: "Cycle", value: `#${c.cycle}` }]} />
      <Field label="Impact on your markets" required hint="Recorded in the audit trail."><TextArea value={t.val("assessment", "")} onChange={(v) => t.set("assessment", v)} placeholder="e.g. The launch change moves uptake in two markets" /></Field>
    </ScreenFrame>
  );
}

export function CountryInputDecisionScreen({ c }: P) {
  const t = useTask(c, "A6");
  return (
    <ScreenFrame c={c} stepId="A6" title="Is Country input required?" intro="Yes: Region requests input from the Country team(s) and they input or refine assumptions by the agreed date. No: the update goes straight to technical QA. Either way the reason is recorded.">
      <Field label="Reason" required hint="Recorded in the audit trail whichever you choose."><TextArea value={t.val("reason", "")} onChange={(v) => t.set("reason", v)} placeholder="e.g. Tender timing differs by country" /></Field>
    </ScreenFrame>
  );
}

// ---------- A7: Country SME inputs ----------

export function SmeInputsScreen({ c }: P) {
  const t = useTask(c, "A7");
  const d = c.deadline;
  const days = t.val<number>("days", d?.requestedDays ?? 10);
  return (
    <ScreenFrame c={c} stepId="A7" title="Country SME inputs" intro="You were notified automatically and have a local copy of the forecast. Record which SMEs you consulted and what they said, and propose when you can respond: the requester sets the deadline, and the Forecast Owner can negotiate it.">
      <div className="rounded-lg border bg-muted/30 p-3 text-sm">
        <p className="flex items-center gap-2 font-medium text-navy-900"><Info className="size-4" /> Notified automatically</p>
        <p className="mt-1 text-xs text-muted-foreground">Countries: {c.countries.map((k) => COUNTRY_MAP[k].name).join(", ")}. Baseline: V{c.version}. Default response window: {d ? `${d.requestedDays} days (until ${formatDay(d.dueDay)})` : "not set"}.</p>
      </div>
      <div className="space-y-2">
        <SectionLabel>SMEs consulted</SectionLabel>
        <ChipSelect options={PEOPLE.smes.map((n) => ({ id: n, label: n }))} value={t.val<string[]>("smes", [])} onChange={(v) => t.set("smes", v)} />
      </div>
      <Field label="What the SMEs said" required hint="Short notes per SME or theme. These support the evidence you attach to individual changes."><TextArea value={t.val("smeNotes", "")} onChange={(v) => t.set("smeNotes", v)} rows={4} /></Field>
      <div className="grid gap-4 md:grid-cols-[220px_1fr]">
        <Field label="Proposed response (days from notification)" required hint={`Would be due ${formatDay((d?.setDay ?? 0) + (Number(days) || 0))}`}>
          <input className={cn(inputClass, "w-full")} type="number" min={1} disabled={!t.canEdit} value={days} onChange={(e) => t.set("days", Number(e.target.value))} />
        </Field>
        <p className="self-end rounded-lg border border-dashed p-3 text-xs text-muted-foreground">Q1: the requesting Country team (or Region) proposes the date. The Forecast Owner can modify or negotiate it, and may also set an annual planning deadline.</p>
      </div>
    </ScreenFrame>
  );
}

// ---------- A8: Country edits assumptions ----------

export function CountryEditScreen({ c }: P) {
  const t = useTask(c, "A8");
  const rows = changedRows(c);
  const missing = rows.filter((r) => !r.prop.evidence.trim()).length;
  const d = c.deadline;
  const q8lead = t.state.settings.q8 === "lead";
  const total = Math.round(rows.reduce((sum, r) => sum + impactOf(ASSUMPTIONS.find((a) => a.id === r.id)!, c.assumptions[r.id], r.prop.value, COUNTRY_MAP[r.country].weight), 0) * 10) / 10;
  return (
    <ScreenFrame c={c} stepId="A8" title="Country edits assumptions" intro="Edit your local country copy: change only what differs in your market and attach evidence for every change. Changes auto-save until you submit, and you can compare versions and scenarios at any time. In this demo you cover every notified market; in production each Country team edits its own copy." noteLabel="Note to Region (optional)">
      <Facts items={[
        { label: "Your changes", value: rows.length },
        { label: "Missing evidence", value: missing ? <Pill tone="bad">{missing}</Pill> : <Pill tone="ok">None</Pill> },
        { label: "Response due", value: d ? formatDay(d.dueDay) : "—" },
        { label: "Estimated effect", value: fmtImpact(total) },
      ]} />
      <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
        <CheckCircle2 className="size-4 text-emerald-600" /> Local country copy, auto-saved. {d ? <>Date proposed by {d.requestedBy.split(" · ")[0]}{d.agreedBy ? `, agreed by ${d.agreedBy.split(" · ")[0]}` : ""}.</> : null}
      </div>
      <CountryEditor c={c} />
      <div className="space-y-2">
        <SectionLabel>Where every country&apos;s changes land globally</SectionLabel>
        <AssumptionRollup c={c} />
      </div>
      <VersionCompare c={c} />
      <BridgeChart c={c} title="What the changes do to 2031 net sales (USD m)" />
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><AlertCircle className="size-3.5" /> Submitting sends this to {c.holders.aor.join(", ")} (Assumption Reviewer, Region). {q8lead ? "Only the Country Assumption Editor Lead can submit (open query Q8)." : "Q8 reading: any Co-lead can submit."}</p>
    </ScreenFrame>
  );
}

// ---------- A9: review ----------

export function ReviewScreen({ c }: P) {
  const rows = changedRows(c);
  const accepted = rows.filter((r) => c.review[r.country]?.[r.id]?.status === "accepted").length;
  const rejected = rows.filter((r) => c.review[r.country]?.[r.id]?.status === "rejected").length;
  return (
    <ScreenFrame c={c} stepId="A9" title="Review country assumptions" intro="As Assumption Reviewer, mark each assumption accepted or rejected with a reason. The decision is accept or reject: if anything is rejected, the whole submission goes back to the Country team." noteLabel="Rationale for sending back (defaults to your comments on rejected assumptions)">
      <AiSummary c={c} stepId="A9" />
      <Facts items={[{ label: "To review", value: rows.length }, { label: "Accepted", value: <Pill tone="ok">{accepted}</Pill> }, { label: "Rejected", value: rejected ? <Pill tone="bad">{rejected}</Pill> : 0 }, { label: "Pending", value: rows.length - accepted - rejected }]} />
      <div className="space-y-2">
        <SectionLabel>Summary by assumption</SectionLabel>
        <AssumptionRollup c={c} showStatus />
      </div>
      <div className="space-y-2">
        <SectionLabel>Decide country by country</SectionLabel>
        <ReviewTable c={c} />
      </div>
      <BridgeChart c={c} title="If everything not rejected is accepted: effect on 2031 net sales (USD m)" />
    </ScreenFrame>
  );
}

// ---------- A10: technical QA / consolidation ----------

export function ConsolidationScreen({ c }: P) {
  const rows = changedRows(c);
  const projected = projectedNetSales(c);
  return (
    <ScreenFrame c={c} stepId="A10" title="Technical QA and consolidation" intro="The CoE validates the accepted inputs and consolidates the countries into one global view before Global and Region confirm.">
      <Facts items={[{ label: "Baseline (V" + c.version + ")", value: `$${c.netSales.toFixed(1)}M` }, { label: "Consolidated draft", value: `$${projected.toFixed(1)}M` }, { label: "Net change", value: fmtImpact(Math.round((projected - c.netSales) * 10) / 10) }, { label: "Changes", value: rows.length }]} />
      <AiSummary c={c} stepId="A10" />
      <div className="grid gap-5 lg:grid-cols-2">
        <ChecksPanel c={c} stepId="A10" />
        <CountryRollup c={c} />
      </div>
      <BridgeChart c={c} title="Consolidated bridge (USD m)" />
      <AssumptionRollup c={c} showStatus />
    </ScreenFrame>
  );
}

export function CountryRollup({ c }: P) {
  const data = c.countries.map((k) => ({
    k,
    v: Math.round(changedRows(c, k).reduce((s, r) => s + impactOf(ASSUMPTIONS.find((a) => a.id === r.id)!, c.assumptions[r.id], r.prop.value, COUNTRY_MAP[k].weight), 0) * 10) / 10,
  }));
  const max = Math.max(1, ...data.map((d) => Math.abs(d.v)));
  return (
    <div className="space-y-2">
      <SectionLabel>Country contribution to 2031 net sales</SectionLabel>
      <ul className="space-y-2 rounded-lg border p-3">
        {data.map((d) => (
          <li key={d.k} className="grid grid-cols-[90px_1fr_70px] items-center gap-2 text-sm">
            <span>{COUNTRY_MAP[d.k].name}</span>
            <span className="relative h-3 rounded bg-muted">
              <span className={cn("absolute top-0 h-3 rounded", d.v < 0 ? "bg-red-400" : "bg-emerald-500")} style={{ width: `${(Math.abs(d.v) / max) * 100}%` }} />
            </span>
            <span className={cn("text-right text-xs font-medium tabular-nums", d.v < 0 ? "text-red-700" : "text-emerald-700")}>{fmtImpact(d.v)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- A11 / A12: handshake ----------

export function HandshakeScreen({ c }: P) {
  const t = useTask(c, "A11");
  const [gNote, setGNote] = React.useState("");
  const [rNote, setRNote] = React.useState("");
  const [dNote, setDNote] = React.useState("");
  const roles = rolesOf(c, t.actor);
  const projected = projectedNetSales(c);
  const hs = c.handshake;
  const degraded = c.ai === "degraded";
  const acked = t.val("ackDegraded", false);
  const canGlobal = roles.includes("forecast-owner") && !hs.global && (!degraded || acked);
  const canRegion = roles.includes("aor") && !hs.region;

  return (
    <ScreenFrame c={c} stepId="A11" title="Global ⇄ Region handshake" intro="Alignment is required. Both sides confirm the consolidated outcome, each with a rationale, so a common baseline is kept from the Global and the Regional perspective. Athena records both; the alignment conversation itself happens offline for now." noFooter>
      <Facts items={[{ label: `Current (V${c.version})`, value: `$${c.netSales.toFixed(1)}M` }, { label: `Proposed (V${c.version + 1})`, value: `$${projected.toFixed(1)}M` }, { label: "Net change", value: fmtImpact(Math.round((projected - c.netSales) * 10) / 10) }, { label: "Changes in this cycle", value: changedRows(c).length }]} />
      <AiSummary c={c} stepId="A11" />
      <BridgeChart c={c} title="From the current version to the proposed one (USD m)" />
      <ScenarioBeforeAfter c={c} projected={projected} />
      <div className="grid gap-5 lg:grid-cols-[1fr_1.7fr]">
        <CountryRollup c={c} />
        <div className="space-y-2">
          <SectionLabel>What goes into V{c.version + 1}</SectionLabel>
          <AssumptionRollup c={c} showStatus />
        </div>
      </div>
      {degraded && !hs.global && (
        <label className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <input type="checkbox" className="mt-1" disabled={!t.canEdit || !roles.includes("forecast-owner")} checked={acked} onChange={(e) => t.set("ackDegraded", e.target.checked)} />
          Global acknowledges this version was prepared while AI services were degraded.
        </label>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <HsCard title="Global confirms" holder={c.holders["forecast-owner"].join(", ")} role="Forecast Owner" done={hs.global} enabled={canGlobal} note={gNote} setNote={setGNote} onConfirm={() => { t.confirm(c.forecastId, "global", gNote); setGNote(""); }} />
        <HsCard title="Region confirms" holder={c.holders.aor.join(", ")} role="Assumption Reviewer" done={hs.region} enabled={canRegion} note={rNote} setNote={setRNote} onConfirm={() => { t.confirm(c.forecastId, "region", rNote); setRNote(""); }} />
      </div>
      {c.stepId === "A11" && ((hs.global && !hs.region && !canRegion) || (hs.region && !hs.global && !canGlobal)) && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          Waiting on {hs.global ? "Region" : "Global"}.
          <Button size="xs" variant="outline" onClick={() => t.setActor(hs.global ? "region" : "accountable")}>Act as {hs.global ? ACTOR_LABELS.region : ACTOR_LABELS.accountable}</Button>
        </p>
      )}
      {hs.notes.length > 0 && <ul className="space-y-1 rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">{hs.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>}
      {c.stepId === "A11" && (roles.includes("forecast-owner") || roles.includes("aor")) && (
        <div className="rounded-lg border border-navy-200 bg-navy-50/50 p-3 text-xs text-navy-900">
          <p className="flex items-center gap-1.5 font-semibold"><Info className="size-3.5" /> If you have not aligned yet</p>
          <p className="mt-1 text-muted-foreground">There is no override: the version cannot be published until Global and Region both confirm. Record where you are and keep talking offline.</p>
          <div className="mt-2 flex gap-2">
            <input className={inputClass} placeholder="What is still open" value={dNote} onChange={(e) => setDNote(e.target.value)} />
            <Button variant="outline" disabled={!dNote.trim()} onClick={() => { t.notAligned(c.forecastId, dNote); setDNote(""); }}>Record: not yet aligned</Button>
          </div>
        </div>
      )}
      {!(c.stepId === "A11") && <p className="text-xs text-muted-foreground">Handshake complete: aligned.</p>}
    </ScreenFrame>
  );
}

function ScenarioBeforeAfter({ c, projected }: P & { projected: number }) {
  const picked = ((c.inputs.B6?.scenarios ?? c.inputs.I5?.scenarios ?? ["base", "upside", "downside"]) as string[]);
  return (
    <div className="space-y-2">
      <SectionLabel>Selected scenarios, before and after (2031 net sales, USD m)</SectionLabel>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40"><tr><th className="px-3 py-2 text-left text-[11px] font-semibold text-muted-foreground">Scenario</th><th className="px-3 py-2 text-right text-[11px] font-semibold text-muted-foreground">V{c.version}</th><th className="px-3 py-2 text-right text-[11px] font-semibold text-muted-foreground">V{c.version + 1} proposed</th><th className="px-3 py-2 text-right text-[11px] font-semibold text-muted-foreground">Change</th></tr></thead>
          <tbody className="divide-y">
            {picked.map((id) => {
              const m = scenarioOption(c, id);
              if (!m) return null;
              const before = c.netSales * m.multiplier;
              const after = projected * m.multiplier;
              return <tr key={id}><td className="px-3 py-1.5">{m.label}</td><td className="px-3 py-1.5 text-right tabular-nums">{before.toFixed(1)}</td><td className="px-3 py-1.5 text-right tabular-nums">{after.toFixed(1)}</td><td className={cn("px-3 py-1.5 text-right tabular-nums", after - before < 0 ? "text-red-700" : "text-emerald-700")}>{fmtImpact(Math.round((after - before) * 10) / 10)}</td></tr>;
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function HsCard({ title, holder, role, done, enabled, note, setNote, onConfirm }: { title: string; holder: string; role: string; done: boolean; enabled: boolean; note: string; setNote: (v: string) => void; onConfirm: () => void }) {
  return (
    <div className={cn("space-y-2 rounded-lg border p-4", done && "border-emerald-300 bg-emerald-50/60")}>
      <p className="flex items-center justify-between text-sm font-semibold text-navy-900">
        <span className="flex items-center gap-2"><Handshake className="size-4 text-muted-foreground" /> {title}</span>
        {done && <span className="flex items-center gap-1 text-xs text-emerald-700"><CheckCircle2 className="size-3.5" /> Confirmed</span>}
      </p>
      <p className="text-xs text-muted-foreground">{role} · {holder}</p>
      {!done && (
        <>
          <textarea className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-60" rows={2} disabled={!enabled} placeholder="Rationale (required)" value={note} onChange={(e) => setNote(e.target.value)} />
          <Button disabled={!enabled || !note.trim()} onClick={onConfirm}>{enabled ? "Confirm" : "Not your role"}</Button>
        </>
      )}
    </div>
  );
}

// ---------- A13: notify ----------

export function NotifyOutcomeScreen({ c }: P) {
  const t = useTask(c, "A13");
  const v = c.versions[c.versions.length - 1];
  const notify = t.val<string[]>("notify", []);
  const edited = c.handshake.notes.some((n) => n.startsWith("Global (last say)"));
  return (
    <ScreenFrame c={c} stepId="A13" title="Notify Region and Countries of the outcome" intro="The final outcome goes to everyone involved. If Global edited anything, the rationale is included. After you submit, the aligned version and its scenarios are pushed to SANITY.">
      <Facts items={[{ label: "New Source of Truth", value: `V${c.version}` }, { label: "2031 net sales", value: `$${c.netSales.toFixed(1)}M` }, { label: "Change", value: v ? fmtImpact(v.delta) : "—" }, { label: "Published in Athena", value: v ? formatDay(v.day) : "—" }]} />
      <div className="space-y-2">
        <SectionLabel>Recipients</SectionLabel>
        <ChipSelect options={[{ id: "Regions", label: "Regions" }, { id: "Countries", label: "Countries", sub: c.countries.join(", ") }, { id: "BD / PM", label: "BD / PM" }, { id: "Audience", label: "Audience (read-only)" }]} value={notify} onChange={(x) => t.set("notify", x)} />
      </div>
      <Field label="Message"><TextArea value={t.val("summary", "")} onChange={(x) => t.set("summary", x)} placeholder="Summary of the outcome" /></Field>
      {edited && <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">Global exercised the last say in the handshake; the rationale is included in the notification.</p>}
      {v && v.summary.length > 0 && (
        <div className="space-y-1"><SectionLabel>What changed in V{c.version}</SectionLabel><ul className="list-disc pl-5 text-sm text-muted-foreground">{v.summary.map((s) => <li key={s}>{s}</li>)}</ul></div>
      )}
    </ScreenFrame>
  );
}

export { COUNTRIES };
