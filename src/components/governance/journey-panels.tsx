"use client";

import * as React from "react";
import { BellRing, CalendarClock, CheckCircle2, Clock, Flag, Handshake as HandshakeIcon, Hourglass, Megaphone, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { inputClass } from "@/components/forecast/section";
import { useGovernance } from "./governance-store";
import {
  ACTIVE_ACTORS,
  ACTOR_LABELS,
  FIXED_WINDOW_DAYS,
  canAct,
  deadlineDelayDays,
  formatDay,
  stepOf,
  waitingOn,
  type AuditKind,
  type GovCase,
} from "@/lib/governance/engine";
import { LANE_ORDER, PHASES, ROLES, rolesFor } from "@/lib/governance/flow";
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

// ---------- Action panel ----------

export function ActionPanel({ c }: { c: GovCase }) {
  const { state, actor, setActor, act, startCycle, markL3, challenge } = useGovernance();
  const step = stepOf(c);
  const [note, setNote] = React.useState("");
  const [days, setDays] = React.useState(String(FIXED_WINDOW_DAYS));
  const [challengeNote, setChallengeNote] = React.useState("");

  const permitted = step ? canAct(state, c, actor) : false;
  const canChallenge = actor === "accountable" && !!step;

  const helper = (() => {
    if (!step) return null;
    const waiting = waitingOn(state, c).map((r) => ROLES[r].label).join(" + ");
    const who = ACTIVE_ACTORS.find((a) => a !== actor && canAct(state, c, a));
    return { waiting, who };
  })();

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2">
          <Flag className="size-4 text-gold-600" />
          {step ? `${step.id} · ${step.label}` : "No cycle in progress"}
        </CardTitle>
        <CardDescription>
          {step ? step.detail : `Cycle complete. ${c.version > 0 ? `V${c.version} is the Source of Truth for the next update cycle.` : ""}`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {/* Idle: start the next cycle / L-3 */}
        {!step && (
          <div className="space-y-2">
            {actor === "accountable" && c.lifecycle === "beforeL3" && (
              <Button variant="outline" onClick={() => markL3(c.forecastId)}>
                A0 · Mark L-3 reached (Assumption Owner &amp; Reviewer passes to Region)
              </Button>
            )}
            {(["accountable", "stakeholders", "region"] as const).includes(actor as never) ? (
              <Button onClick={() => startCycle(c.forecastId)}>Request forecast update ({c.lifecycle === "afterL3" ? "A1" : "B1"})</Button>
            ) : (
              <p className="text-xs text-muted-foreground">Updates are requested yearly or on events by the Forecast Owner, or by authorised stakeholders and Region.</p>
            )}
          </div>
        )}

        {/* Handshake */}
        {step?.id === "A10" && <HandshakePanel c={c} />}

        {/* Generic step actions */}
        {step && step.id !== "A10" && (
          <div className="space-y-3">
            {permitted ? (
              <>
                {step.id === "A4" && state.settings.q1 === "owner" && (
                  <label className="block space-y-1 text-xs font-medium text-navy-800">
                    Time window for Countries and Global (days)
                    <input className={cn(inputClass, "max-w-[140px]")} type="number" min={1} value={days} onChange={(e) => setDays(e.target.value)} />
                  </label>
                )}
                {step.id === "A4" && state.settings.q1 === "fixed" && (
                  <p className="text-xs text-muted-foreground">Q1 reading: window fixed per archetype ({FIXED_WINDOW_DAYS} days).</p>
                )}
                {step.actions.some((a) => a.note) && (
                  <label className="block space-y-1 text-xs font-medium text-navy-800">
                    {step.actions.find((a) => a.note)?.note?.label}
                    <textarea
                      className="min-h-16 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                  </label>
                )}
                <div className="flex flex-wrap gap-2">
                  {step.actions.map((a) => (
                    <Button
                      key={a.id}
                      variant={a.tone === "reject" ? "destructive" : a.tone === "neutral" ? "outline" : "default"}
                      disabled={!!a.note?.required && !note.trim()}
                      onClick={() => act(c.forecastId, a.id, note, Number(days) || FIXED_WINDOW_DAYS)}
                    >
                      {a.label}
                    </Button>
                  ))}
                </div>
              </>
            ) : (
              <div className="rounded-lg border border-dashed bg-muted/40 p-3 text-xs">
                <p className="flex items-center gap-1.5 font-semibold text-navy-800"><Hourglass className="size-3.5" /> Waiting on {helper?.waiting}</p>
                <p className="mt-1 text-muted-foreground">You are acting as {ACTOR_LABELS[actor]}, who does not hold this step.</p>
                {helper?.who && (
                  <Button size="xs" variant="outline" className="mt-2" onClick={() => setActor(helper.who!)}>
                    Act as {ACTOR_LABELS[helper.who]}
                  </Button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Challenge (decision 2) */}
        {canChallenge && (
          <details className="rounded-lg border bg-muted/30 p-3">
            <summary className="cursor-pointer text-xs font-semibold text-navy-800">Global can challenge assumptions at any stage</summary>
            <div className="mt-2 flex gap-2">
              <input className={inputClass} placeholder="Challenge or comment (recorded in the audit trail)" value={challengeNote} onChange={(e) => setChallengeNote(e.target.value)} />
              <Button
                variant="outline"
                disabled={!challengeNote.trim()}
                onClick={() => {
                  challenge(c.forecastId, challengeNote);
                  setChallengeNote("");
                }}
              >
                Raise
              </Button>
            </div>
          </details>
        )}
      </CardContent>
    </Card>
  );
}

function HandshakePanel({ c }: { c: GovCase }) {
  const { state, actor, confirm, resolve } = useGovernance();
  const [gNote, setGNote] = React.useState("");
  const [rNote, setRNote] = React.useState("");
  const [dNote, setDNote] = React.useState("");
  const roles = rolesFor(actor, c.lifecycle);
  const q5 = state.settings.q5;
  const hs = c.handshake;

  return (
    <div className="space-y-3">
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <HandshakeIcon className="size-3.5" /> Two buttons. Athena records both confirmations plus a rationale; alignment itself stays offline for now.
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        <HsSide
          title="A10 · Global confirms"
          role="Forecast Owner"
          done={hs.global}
          enabled={roles.includes("forecast-owner")}
          note={gNote}
          setNote={setGNote}
          onConfirm={() => {
            confirm(c.forecastId, "global", gNote);
            setGNote("");
          }}
        />
        <HsSide
          title="A11 · Region confirms"
          role="Assumption Owner & Reviewer (Region)"
          done={hs.region}
          enabled={roles.includes("aor")}
          note={rNote}
          setNote={setRNote}
          onConfirm={() => {
            confirm(c.forecastId, "region", rNote);
            setRNote("");
          }}
        />
      </div>
      {hs.notes.length > 0 && (
        <ul className="space-y-1 rounded-lg bg-muted/40 p-2.5 text-xs text-muted-foreground">
          {hs.notes.map((n, i) => <li key={i}>{n}</li>)}
        </ul>
      )}
      {actor === "accountable" && (
        <div className="rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-xs text-yellow-950">
          <p className="flex items-center gap-1.5 font-semibold"><ShieldAlert className="size-3.5" /> Q5 · Cannot align?</p>
          <p className="mt-1">{q5 === "global" ? "Assumed: Global has the last say." : "Assumed: the handshake is escalated."}{hs.escalated && " Escalation already logged."}</p>
          <div className="mt-2 flex gap-2">
            <input className={inputClass} placeholder="Rationale" value={dNote} onChange={(e) => setDNote(e.target.value)} />
            <Button
              variant="outline"
              disabled={!dNote.trim()}
              onClick={() => {
                resolve(c.forecastId, dNote);
                setDNote("");
              }}
            >
              {q5 === "global" ? "Global decides" : "Escalate"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function HsSide({ title, role, done, enabled, note, setNote, onConfirm }: { title: string; role: string; done: boolean; enabled: boolean; note: string; setNote: (v: string) => void; onConfirm: () => void }) {
  return (
    <div className={cn("space-y-2 rounded-lg border p-3", done && "border-emerald-300 bg-emerald-50/60")}>
      <p className="flex items-center justify-between text-xs font-semibold text-navy-900">
        {title}
        {done && <span className="flex items-center gap-1 text-emerald-700"><CheckCircle2 className="size-3.5" /> Confirmed</span>}
      </p>
      <p className="text-[11px] text-muted-foreground">{role}</p>
      {!done && (
        <>
          <input className={inputClass} placeholder="Rationale (required)" value={note} disabled={!enabled} onChange={(e) => setNote(e.target.value)} />
          <Button size="sm" disabled={!enabled || !note.trim()} onClick={onConfirm}>{enabled ? "Confirm" : "Not your role"}</Button>
        </>
      )}
    </div>
  );
}

// ---------- Versions ----------

export function VersionChain({ c }: { c: GovCase }) {
  const versions = c.audit.filter((a) => a.kind === "version");
  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle>Versions &amp; SANITY</CardTitle><CardDescription>Only final versions are pushed to SANITY. Vn+1 becomes the Source of Truth for the next cycle.</CardDescription></CardHeader>
      <CardContent>
        <div className="flex flex-wrap items-center gap-2">
          {versions.length === 0 && <span className="text-xs text-muted-foreground">Nothing pushed to SANITY yet.</span>}
          {versions.map((v, i) => {
            const n = i + 1;
            const latest = n === versions.length;
            return (
              <React.Fragment key={v.id}>
                {i > 0 && <span className="text-muted-foreground">→</span>}
                <span className={cn("rounded-lg border px-2.5 py-1 text-xs", latest ? "border-emerald-400 bg-emerald-50 font-semibold text-emerald-900" : "bg-muted/50 text-muted-foreground")} title={formatDay(v.day)}>
                  V{n}{latest && " · Source of Truth"}
                </span>
              </React.Fragment>
            );
          })}
          {c.stepId && (
            <>
              <span className="text-muted-foreground">⇢</span>
              <span className="rounded-lg border border-dashed px-2.5 py-1 text-xs text-muted-foreground">V{c.version + 1} draft · stays in Athena</span>
            </>
          )}
        </div>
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
        <CardDescription>Owner sets the response due date; automated reminders at D-3, D-2, D-1; escalation on D+1.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-xs">
        {!d ? (
          <p className="text-muted-foreground">No request open. The due date is set when the Forecast Owner notifies Countries (A4).</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Fact label="Time window comment" value={d.windowNote || "—"} />
              <Fact label="Response due" value={formatDay(d.dueDay)} />
            </div>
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

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted/40 p-2">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-navy-900">{value}</p>
    </div>
  );
}

// ---------- Audit trail ----------

const KIND_STYLE: Record<AuditKind, string> = {
  step: "bg-navy-500",
  system: "bg-slate-400",
  role: "bg-teal-500",
  version: "bg-emerald-500",
  deadline: "bg-amber-500",
  challenge: "bg-purple-500",
  "case-log": "bg-orange-400",
  archetype: "bg-slate-300",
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
        <ol className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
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
