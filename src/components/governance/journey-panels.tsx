"use client";

import * as React from "react";
import { BellRing, CalendarClock, CheckCircle2, Clock, Megaphone, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useGovernance } from "./governance-store";
import { deadlineDelayDays, formatDay, isOwner, stepOf, type AuditKind, type GovCase } from "@/lib/governance/engine";
import { LANE_ORDER, PHASES, ROLES } from "@/lib/governance/flow";
import { cn } from "@/lib/utils";

// ---------- Demo clock ----------

export function DemoClock() {
  const { state, advance } = useGovernance();
  return (
    <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-xs">
      <CalendarClock className="size-3.5 text-gold-600" />
      <span className="text-muted-foreground">Demo date</span>
      <span className="font-semibold text-navy-900">{formatDay(state.day)}</span>
      <Button size="xs" variant="outline" onClick={() => advance(1)}>+1 day</Button>
      <Button size="xs" variant="outline" onClick={() => advance(3)}>+3 days</Button>
    </div>
  );
}

// ---------- Versions ----------

export function VersionChain({ c, hideDraft = false }: { c: GovCase; hideDraft?: boolean }) {
  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle>Versions &amp; SANITY</CardTitle><CardDescription>Only final versions are pushed to SANITY, with their scenarios. Drafts stay in Athena. The latest is the Source of Truth.</CardDescription></CardHeader>
      <CardContent className="space-y-2">
        {c.versions.length === 0 && <p className="text-xs text-muted-foreground">Nothing pushed to SANITY yet.</p>}
        <ol className="space-y-1.5">
          {[...c.versions].reverse().map((v) => {
            const latest = v.n === c.version;
            return (
              <li key={v.n} className={cn("flex flex-wrap items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs", latest ? "border-emerald-400 bg-emerald-50 text-emerald-900" : "bg-muted/40 text-muted-foreground")}>
                <span className="font-semibold">V{v.n}</span>
                <span className="tabular-nums">${v.netSales.toFixed(1)}M</span>
                {v.n > 1 && <span className={cn("tabular-nums", v.delta < 0 ? "text-red-700" : "text-emerald-700")}>{v.delta > 0 ? "+" : ""}{v.delta.toFixed(1)}</span>}
                {v.aligned && <span title="Aligned by Global and Region" className="rounded bg-emerald-200 px-1 text-[10px] font-semibold text-emerald-900">Aligned</span>}
                <span className="ml-auto">{formatDay(v.day)}{latest && " · Source of Truth"}</span>
                {v.archivedDay !== undefined && <span className="basis-full text-[10px] text-muted-foreground" title={v.scenarios.map((x) => `${x.label} $${x.netSales.toFixed(1)}M`).join(" · ")}>Stored in SANITY with {v.scenarios.length} scenarios: {v.scenarios.map((x) => x.label.split(" (")[0]).join(", ")}</span>}
              </li>
            );
          })}
        </ol>
        {c.stepId && !hideDraft && <p className="rounded-lg border border-dashed px-2.5 py-1.5 text-xs text-muted-foreground">V{c.version + 1} draft · stays in Athena until approved and published</p>}
      </CardContent>
    </Card>
  );
}

// ---------- Role holders ----------

export function RoleHolders({ c }: { c: GovCase }) {
  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle>Platform role holders</CardTitle><CardDescription>Roles, not people. Holders change by phase.</CardDescription></CardHeader>
      <CardContent className="space-y-2">
        {LANE_ORDER.map((r) => {
          const active = c.stepId && stepOf(c)?.role === r;
          return (
            <div key={r} className={cn("flex items-start gap-2 rounded-lg px-2 py-1.5 text-xs", active && "bg-gold-50 ring-1 ring-gold-300")}>
              <span className="mt-1 size-2.5 shrink-0 rounded-full" style={{ backgroundColor: ROLES[r].color }} />
              <div>
                <p className="font-semibold text-navy-900">{ROLES[r].label}</p>
                <p className="text-muted-foreground">{c.holders[r].length ? c.holders[r].join(", ") : <em>Not yet assigned ({ROLES[r].heldBy[c.lifecycle]})</em>}</p>
              </div>
            </div>
          );
        })}
        <p className="text-[11px] text-muted-foreground">Lifecycle: {PHASES[c.lifecycle].short}</p>
      </CardContent>
    </Card>
  );
}

// ---------- Global-Country interaction deadline ----------

export function DeadlinePanel({ c }: { c: GovCase }) {
  const { state } = useGovernance();
  const d = c.deadline;
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2"><Megaphone className="size-4 text-gold-600" /> Global–Country interaction</CardTitle>
        <CardDescription>The requester proposes the response date and the Forecast Owner can negotiate it. Reminders at D-3, D-2, D-1; escalation on D+1.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-xs">
        {!d ? (
          <p className="text-muted-foreground">No request open. Countries are notified automatically after the central baseline (A4a), with a default response window the Country team can change.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Fact label="Proposed by" value={d.requestedBy.split(" · ")[0]} />
              <Fact label="Response due" value={formatDay(d.dueDay)} />
              <Fact label="Agreed by" value={d.agreedBy ? d.agreedBy.split(" · ")[0] : "Not negotiated"} />
              <Fact label="Note" value={d.windowNote || "—"} />
            </div>
            <OwnerDeadline c={c} />
            <div className="flex flex-wrap gap-1.5">
              {[3, 2, 1].map((off) => {
                const sent = d.remindersSent.includes(off);
                return (
                  <span key={off} className={cn("flex items-center gap-1 rounded-full border px-2 py-0.5", sent ? "border-gold-400 bg-gold-100 text-gold-900" : "text-muted-foreground")}>
                    <BellRing className="size-3" /> D-{off} {sent ? "sent" : formatDay(d.dueDay - off)}
                  </span>
                );
              })}
              <span className={cn("flex items-center gap-1 rounded-full border px-2 py-0.5", d.escalation ? "border-red-300 bg-red-50 text-red-800" : "text-muted-foreground")}>
                <ShieldAlert className="size-3" /> D+1 {d.escalation ? "escalated" : formatDay(d.dueDay + 1)}
              </span>
            </div>
            <p className="flex items-center gap-1.5 font-medium">
              {d.received ? <><CheckCircle2 className="size-3.5 text-emerald-600" /> Input received by due date — proceed with review</> : <><Clock className="size-3.5 text-gold-600" /> Input not received yet ({Math.max(0, d.dueDay - state.day)} days left)</>}
            </p>
            {d.escalation && (
              <div className="rounded-lg border border-red-200 bg-red-50/60 p-2.5">
                <p className="font-semibold text-red-900">Information captured in logs (audit trail)</p>
                <dl className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-red-950">
                  <dt className="text-red-800">Forecast R/A</dt><dd>{c.forecastId}</dd>
                  <dt className="text-red-800">Original committed deadline</dt><dd>{formatDay(d.dueDay)}</dd>
                  <dt className="text-red-800">Missed deadline status</dt><dd>Missed</dd>
                  <dt className="text-red-800">Escalation date &amp; recipient</dt><dd>{formatDay(d.escalation.day)} · {d.escalation.recipient}</dd>
                  <dt className="text-red-800">Delay (days)</dt><dd>{deadlineDelayDays(d, state.day)}</dd>
                </dl>
              </div>
            )}
          </>
        )}
        <DemoClock />
      </CardContent>
    </Card>
  );
}

function OwnerDeadline({ c }: { c: GovCase }) {
  const { actor, overrideDeadline } = useGovernance();
  const [days, setDays] = React.useState("");
  const [note, setNote] = React.useState("");
  if (!c.deadline || c.deadline.received || !isOwner(c, actor)) return null;
  return (
    <div className="space-y-1.5 rounded-lg border border-dashed p-2.5">
      <p className="font-semibold text-navy-900">Forecast Owner: modify or negotiate the date</p>
      <div className="flex gap-1.5">
        <input className="h-8 w-20 rounded-lg border border-input bg-card px-2 text-sm" type="number" min={1} placeholder="days" value={days} onChange={(e) => setDays(e.target.value)} />
        <input className="h-8 flex-1 rounded-lg border border-input bg-card px-2 text-sm" placeholder="Reason (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        <Button size="sm" disabled={!(Number(days) >= 1)} onClick={() => { overrideDeadline(c.forecastId, Number(days), note); setDays(""); setNote(""); }}>Agree</Button>
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted/40 p-2">
      <p className="text-[10px] font-semibold text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-navy-900">{value}</p>
    </div>
  );
}

// ---------- Audit trail ----------

const KIND_STYLE: Record<AuditKind, string> = {
  step: "bg-navy-500",
  scenario: "bg-violet-500",
  system: "bg-slate-400",
  role: "bg-teal-500",
  version: "bg-emerald-500",
  deadline: "bg-amber-500",
  challenge: "bg-purple-500",
  "case-log": "bg-orange-400",
  profile: "bg-slate-300",
};

export function AuditTrail({ c }: { c: GovCase }) {
  const rows = [...c.audit].reverse();
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle>Audit trail</CardTitle>
        <CardDescription>Revisions, assumptions, approvals and decisions are all recorded. Newest first.</CardDescription>
      </CardHeader>
      <CardContent>
        <ol tabIndex={0} aria-label="Audit trail entries" className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
          {rows.map((r) => (
            <li key={r.id} className="flex gap-3 text-xs">
              <span className={cn("mt-1 size-2 shrink-0 rounded-full", KIND_STYLE[r.kind])} />
              <div className="min-w-0">
                <p className="font-medium text-navy-900">{r.action}</p>
                {r.note && <p className="mt-0.5 text-muted-foreground">{r.note}</p>}
                <p className="mt-0.5 text-[11px] text-muted-foreground">{formatDay(r.day)} · {r.actor}</p>
              </div>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}

export { Badge };
