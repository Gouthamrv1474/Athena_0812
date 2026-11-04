"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, FileSpreadsheet, Handshake, Mail, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ASSUMPTIONS, COUNTRIES, COUNTRY_MAP, PEOPLE, SCENARIOS, fmtImpact, impactOf } from "@/lib/governance/assumptions";
import { ACTOR_LABELS, FIXED_WINDOW_DAYS, formatDay, type GovCase } from "@/lib/governance/engine";
import { changedRows, projectedNetSales } from "@/lib/governance/step-rules";
import { rolesFor } from "@/lib/governance/flow";
import { cn } from "@/lib/utils";
import { AiSummary, BaselineTable, BridgeChart, ChangesTable, ChecksPanel, CountryEditor, ReviewTable } from "./shared";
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

// ---------- A1b / B2: Update? decision ----------

export function UpdateDecisionScreen({ c, stepId, requestStep }: P & { stepId: "A1b" | "B2"; requestStep: "A1" | "B1" }) {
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

// ---------- A2 / B3: confirm as is ----------

export function ConfirmAsIsScreen({ c, stepId }: P & { stepId: "A2" | "B3" }) {
  return (
    <ScreenFrame c={c} stepId={stepId} title="Confirm the forecast as is" intro="No update is needed. The forecast stays at the current Source of Truth version and no new version is created; the reason is recorded." noteLabel="Reason for no update">
      <Facts items={[{ label: "Stays at", value: `V${c.version}` }, { label: "2031 net sales", value: `$${c.netSales.toFixed(1)}M` }]} />
    </ScreenFrame>
  );
}

// ---------- A3: central baseline ----------

export function BaselineScreen({ c }: P) {
  const last = c.versions[c.versions.length - 1];
  return (
    <ScreenFrame c={c} stepId="A3" title="Set the central baseline" intro="The CoE fixes the starting point for this cycle: the current Source of Truth. Countries change a known version, not a moving target.">
      <Facts items={[{ label: "Baseline version", value: `V${c.version}` }, { label: "2031 net sales", value: `$${c.netSales.toFixed(1)}M` }, { label: "Pushed", value: last ? formatDay(last.day) : "—" }, { label: "Cycle", value: `#${c.cycle}` }]} />
      <BaselineTable c={c} />
    </ScreenFrame>
  );
}

// ---------- A4: Notify Countries ----------

export function NotifyCountriesScreen({ c }: P) {
  const t = useTask(c, "A4");
  const fixed = t.state.settings.q1 === "fixed";
  const days = fixed ? FIXED_WINDOW_DAYS : t.val<number>("days", FIXED_WINDOW_DAYS);
  const countries = t.val<string[]>("countries", []);
  const open = t.val<string[]>("assumptionsOpen", ASSUMPTIONS.map((a) => a.id));
  const message = t.val("message", "Please review the baseline and submit your market assumptions with evidence.");
  return (
    <ScreenFrame c={c} stepId="A4" title="Notify Countries" intro="One step in Athena replaces the kickoff meeting. Choose who is notified, what they may change and how long they have; the Country Assumption Editor Lead role is created for each country." noteLabel="Comment: time window given to Countries and Global for new assumptions">
      <div className="space-y-2">
        <SectionLabel>Countries to notify</SectionLabel>
        <ChipSelect options={COUNTRIES.map((k) => ({ id: k.code, label: k.name, sub: `Lead: ${k.lead}` }))} value={countries} onChange={(v) => t.set("countries", v)} />
      </div>
      <div className="space-y-2">
        <SectionLabel>Assumptions Countries may change</SectionLabel>
        <ChipSelect options={ASSUMPTIONS.map((a) => ({ id: a.id, label: a.label }))} value={open} onChange={(v) => t.set("assumptionsOpen", v)} />
      </div>
      <div className="grid gap-4 md:grid-cols-[200px_1fr]">
        <Field label="Time window (days)" required hint={fixed ? "Q1 reading: fixed per archetype" : "Set by the Owner (open query Q1)"}>
          <input className={cn(inputClass, "w-full")} type="number" min={1} disabled={fixed || !t.canEdit} value={days} onChange={(e) => t.set("days", Number(e.target.value))} />
        </Field>
        <Field label="Message to Countries"><TextArea value={message} onChange={(v) => t.set("message", v)} rows={2} /></Field>
      </div>
      <div className="rounded-lg border bg-muted/30 p-4 text-sm">
        <p className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"><Mail className="size-3.5" /> What Countries receive</p>
        <p className="mt-2 font-medium text-navy-900">SDZ forecast update: input needed by {formatDay(t.state.day + (Number(days) || 0))}</p>
        <p className="mt-1 text-muted-foreground">{message}</p>
        <p className="mt-2 text-xs text-muted-foreground">To: {countries.length ? countries.map((k) => `${COUNTRY_MAP[k].name} (${COUNTRY_MAP[k].lead})`).join(", ") : "select countries"} · Baseline: V{c.version} · Reminders at D-3, D-2, D-1; escalation on D+1</p>
      </div>
    </ScreenFrame>
  );
}

// ---------- A5: Editor Lead shares with Co-leads ----------

export function ShareScreen({ c }: P) {
  const t = useTask(c, "A5");
  const assign = t.val<Record<string, string[]>>("assign", {});
  const smes = t.val<string[]>("smes", []);
  return (
    <ScreenFrame c={c} stepId="A5" title="Share the forecast with your Co-leads" intro="As Country Assumption Editor Lead you pass the forecast to the Co-leads who will update the assumptions in the shared file, and note which SMEs they will consult.">
      {c.countries.map((k) => {
        const country = COUNTRY_MAP[k];
        return (
          <div key={k} className="rounded-lg border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-navy-900">{country.name} <span className="font-normal text-muted-foreground">· Editor Lead {country.lead}</span></p>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><FileSpreadsheet className="size-3.5" /> SDZ_Assumptions_{k}_V{c.version}.xlsx</span>
            </div>
            <div className="mt-2"><SectionLabel>Co-leads</SectionLabel></div>
            <div className="mt-1.5"><ChipSelect options={country.coleads.map((n) => ({ id: n, label: n }))} value={assign[k] ?? []} onChange={(v) => t.set("assign", { ...assign, [k]: v })} /></div>
          </div>
        );
      })}
      <div className="space-y-2">
        <SectionLabel>SMEs the Co-leads will consult</SectionLabel>
        <ChipSelect options={PEOPLE.smes.map((n) => ({ id: n, label: n }))} value={smes} onChange={(v) => t.set("smes", v)} />
      </div>
      {c.deadline && <p className="text-xs text-muted-foreground">Response due {formatDay(c.deadline.dueDay)}. {c.countries.length} countr{c.countries.length > 1 ? "ies" : "y"} notified.</p>}
    </ScreenFrame>
  );
}

// ---------- A6: Co-leads update assumptions ----------

export function CoLeadEditScreen({ c }: P) {
  const t = useTask(c, "A6");
  const own = changedRows(c);
  const missing = own.filter((r) => !r.prop.evidence.trim()).length;
  const d = c.deadline;
  return (
    <ScreenFrame c={c} stepId="A6" title="Update assumptions in the shared file" intro="Change the assumptions that differ in your market and attach the evidence. Region reviews these next, so each change should stand on its own. In this demo you cover every notified market; in production each country team edits its own file.">
      <Facts items={[
        { label: "Your changes", value: own.length },
        { label: "Missing evidence", value: missing ? <Pill tone="bad">{missing}</Pill> : <Pill tone="ok">None</Pill> },
        { label: "Response due", value: d ? `${formatDay(d.dueDay)}` : "—" },
        { label: "Reminders sent", value: d && d.remindersSent.length ? d.remindersSent.map((x) => `D-${x}`).join(", ") : "None yet" },
      ]} />
      <CountryEditor c={c} />
      <BridgeChart c={c} title="What your changes do to 2031 net sales (USD m)" />
      {t.canEdit && <p className="text-xs text-muted-foreground">Only the Editor Lead pushes to the Assumption Owner &amp; Reviewer (open query Q8). When you are done, the Lead takes the next step.</p>}
    </ScreenFrame>
  );
}

// ---------- A7: push ----------

export function PushScreen({ c }: P) {
  const t = useTask(c, "A7");
  const rows = changedRows(c);
  const noEvidence = rows.filter((r) => !r.prop.evidence.trim()).length;
  const total = Math.round(rows.reduce((s, r) => s + impactOf(ASSUMPTIONS.find((a) => a.id === r.id)!, c.assumptions[r.id], r.prop.value, COUNTRY_MAP[r.country].weight), 0) * 10) / 10;
  return (
    <ScreenFrame c={c} stepId="A7" title="Push assumptions to the Assumption Owner & Reviewer" intro="Review what the Co-leads prepared and send it to Region for review. Held by the Editor Lead; whether any Co-lead may push is open query Q8.">
      <Facts items={[{ label: "Countries", value: c.countries.map((k) => k).join(", ") }, { label: "Changes", value: rows.length }, { label: "Evidence", value: noEvidence ? <Pill tone="bad">{noEvidence} missing</Pill> : <Pill tone="ok">Complete</Pill> }, { label: "Estimated effect", value: fmtImpact(total) }]} />
      <ChangesTable c={c} />
      <BridgeChart c={c} />
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><AlertCircle className="size-3.5" /> Goes to: {c.holders.aor.join(", ")} (Assumption Owner &amp; Reviewer, Region){t.state.settings.q8 === "any" ? " · Q8 reading: any Co-lead can push" : ""}</p>
    </ScreenFrame>
  );
}

// ---------- A8: review ----------

export function ReviewScreen({ c }: P) {
  const rows = changedRows(c);
  const accepted = rows.filter((r) => c.review[r.country]?.[r.id]?.status === "accepted").length;
  const rejected = rows.filter((r) => c.review[r.country]?.[r.id]?.status === "rejected").length;
  return (
    <ScreenFrame c={c} stepId="A8" title="Review country assumptions" intro="As Assumption Owner & Reviewer, mark each assumption accepted or rejected with a reason. The decision is accept or reject: if anything is rejected, the whole push goes back to the Co-leads." noteLabel="Rationale for sending back (defaults to your comments on rejected assumptions)">
      <AiSummary c={c} stepId="A8" />
      <Facts items={[{ label: "To review", value: rows.length }, { label: "Accepted", value: <Pill tone="ok">{accepted}</Pill> }, { label: "Rejected", value: rejected ? <Pill tone="bad">{rejected}</Pill> : 0 }, { label: "Pending", value: rows.length - accepted - rejected }]} />
      <ReviewTable c={c} />
      <BridgeChart c={c} title="If everything not rejected is accepted: effect on 2031 net sales (USD m)" />
    </ScreenFrame>
  );
}

// ---------- A9: technical QA / consolidation ----------

export function ConsolidationScreen({ c }: P) {
  const rows = changedRows(c);
  const projected = projectedNetSales(c);
  return (
    <ScreenFrame c={c} stepId="A9" title="Technical QA and consolidation" intro="The CoE validates the accepted inputs and consolidates the countries into one global view before Global and Region confirm.">
      <Facts items={[{ label: "Baseline (V" + c.version + ")", value: `$${c.netSales.toFixed(1)}M` }, { label: "Consolidated draft", value: `$${projected.toFixed(1)}M` }, { label: "Net change", value: fmtImpact(Math.round((projected - c.netSales) * 10) / 10) }, { label: "Changes", value: rows.length }]} />
      <AiSummary c={c} stepId="A9" />
      <div className="grid gap-5 lg:grid-cols-2">
        <ChecksPanel c={c} stepId="A9" />
        <CountryRollup c={c} />
      </div>
      <BridgeChart c={c} title="Consolidated bridge (USD m)" />
      <ChangesTable c={c} showStatus />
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

// ---------- A10 / A11: handshake ----------

export function HandshakeScreen({ c }: P) {
  const t = useTask(c, "A10");
  const [gNote, setGNote] = React.useState("");
  const [rNote, setRNote] = React.useState("");
  const [dNote, setDNote] = React.useState("");
  const roles = rolesFor(t.actor, c.lifecycle);
  const projected = projectedNetSales(c);
  const hs = c.handshake;
  const q5 = t.state.settings.q5;
  const degraded = c.ai === "degraded";
  const acked = t.val("ackDegraded", false);
  const canGlobal = roles.includes("forecast-owner") && !hs.global && (!degraded || acked);
  const canRegion = roles.includes("aor") && !hs.region;

  return (
    <ScreenFrame c={c} stepId="A10" title="Global ⇄ Region handshake" intro="Both sides confirm the consolidated outcome, each with a rationale. Athena records both; the alignment conversation itself happens offline for now." noFooter>
      <Facts items={[{ label: `Current (V${c.version})`, value: `$${c.netSales.toFixed(1)}M` }, { label: `Proposed (V${c.version + 1})`, value: `$${projected.toFixed(1)}M` }, { label: "Net change", value: fmtImpact(Math.round((projected - c.netSales) * 10) / 10) }, { label: "Changes in this cycle", value: changedRows(c).length }]} />
      <AiSummary c={c} stepId="A10" />
      <BridgeChart c={c} title="From the current version to the proposed one (USD m)" />
      <ScenarioBeforeAfter c={c} projected={projected} />
      <div className="grid gap-5 lg:grid-cols-[1fr_1.7fr]">
        <CountryRollup c={c} />
        <div className="space-y-2">
          <SectionLabel>What goes into V{c.version + 1}</SectionLabel>
          <ChangesTable c={c} showStatus />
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
        <HsCard title="Region confirms" holder={c.holders.aor.join(", ")} role="Assumption Owner & Reviewer" done={hs.region} enabled={canRegion} note={rNote} setNote={setRNote} onConfirm={() => { t.confirm(c.forecastId, "region", rNote); setRNote(""); }} />
      </div>
      {c.stepId === "A10" && ((hs.global && !hs.region && !canRegion) || (hs.region && !hs.global && !canGlobal)) && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          Waiting on {hs.global ? "Region" : "Global"}.
          <Button size="xs" variant="outline" onClick={() => t.setActor(hs.global ? "region" : "accountable")}>Act as {hs.global ? ACTOR_LABELS.region : ACTOR_LABELS.accountable}</Button>
        </p>
      )}
      {hs.notes.length > 0 && <ul className="space-y-1 rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">{hs.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>}
      {t.actor === "accountable" && c.stepId === "A10" && (
        <div className="rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-xs text-yellow-950">
          <p className="flex items-center gap-1.5 font-semibold"><ShieldAlert className="size-3.5" /> Q5 · If you cannot align</p>
          <p className="mt-1">{q5 === "global" ? "Assumed: Global has the last say." : "Assumed: the handshake is escalated."}{hs.escalated && " Escalation already logged."}</p>
          <div className="mt-2 flex gap-2">
            <input className={inputClass} placeholder="Rationale" value={dNote} onChange={(e) => setDNote(e.target.value)} />
            <Button variant="outline" disabled={!dNote.trim()} onClick={() => { t.resolve(c.forecastId, dNote); setDNote(""); }}>{q5 === "global" ? "Global decides" : "Escalate"}</Button>
          </div>
        </div>
      )}
      {!(c.stepId === "A10") && <p className="text-xs text-muted-foreground">Handshake complete.</p>}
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
              const m = SCENARIOS.find((s) => s.id === id);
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
    <ScreenFrame c={c} stepId="A13" title="Notify Region and Countries of the outcome" intro="The final outcome goes to everyone involved. If Global edited anything, the rationale is included.">
      <Facts items={[{ label: "New Source of Truth", value: `V${c.version}` }, { label: "2031 net sales", value: `$${c.netSales.toFixed(1)}M` }, { label: "Change", value: v ? fmtImpact(v.delta) : "—" }, { label: "Pushed to SANITY", value: v ? formatDay(v.day) : "—" }]} />
      <div className="space-y-2">
        <SectionLabel>Recipients</SectionLabel>
        <ChipSelect options={[{ id: "Regions", label: "Regions" }, { id: "Countries", label: "Countries", sub: c.countries.join(", ") }, { id: "Cross-functional stakeholders", label: "Cross-functional stakeholders" }, { id: "Audience", label: "Audience (read-only)" }]} value={notify} onChange={(x) => t.set("notify", x)} />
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
