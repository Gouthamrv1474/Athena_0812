"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, Eye, Lock, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { inputClass } from "@/components/forecast/section";
import { useGovernance } from "../governance-store";
import { ACTIVE_ACTORS, ACTOR_LABELS, ACTOR_NAMES, canAct, stepOf, waitingOn, whyCannotAct, type GovCase } from "@/lib/governance/engine";
import { ROLES, STEP_MAP } from "@/lib/governance/flow";
import { blockers, composeRejectNote, inp } from "@/lib/governance/step-rules";
import { cn } from "@/lib/utils";

const EditCtx = React.createContext(true);
/** True when the acting role may edit the current screen. Form primitives read this so read-only viewers can still browse. */
export const useEditable = () => React.useContext(EditCtx);

/** Everything a task screen needs: the store, whether the acting role may edit, and typed access to the step's saved inputs. */
export function useTask(c: GovCase, stepId: string) {
  const store = useGovernance();
  const canEdit = canAct(store.state, c, store.actor) && c.stepId === stepId;
  return {
    ...store,
    canEdit,
    id: c.forecastId,
    val: <T,>(key: string, fallback: T) => inp<T>(c, stepId, key, fallback),
    set: (key: string, value: unknown) => store.setInput(c.forecastId, stepId, key, value),
  };
}

type FrameProps = {
  c: GovCase;
  stepId: string;
  title: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
  /** Hide the standard action footer (screens that bring their own buttons). */
  noFooter?: boolean;
  /** Label for the shared note box shown above the buttons. */
  noteLabel?: string;
};

/** Shared chrome for every task screen: who it belongs to, a permission banner, validation, and the step's actions. */
export function ScreenFrame({ c, stepId, title, intro, children, noFooter, noteLabel }: FrameProps) {
  const t = useTask(c, stepId);
  const step = STEP_MAP[stepId];
  const role = ROLES[step.role];
  const active = c.stepId === stepId;
  const who = active ? ACTIVE_ACTORS.find((a) => a !== t.actor && canAct(t.state, c, a)) : undefined;
  const noteAction = step.actions.find((a) => a.note);
  const note = t.val<string>("note", "");

  return (
    <Card>
      <CardHeader className="rounded-t-xl border-b bg-muted/30 pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[11px] font-semibold text-muted-foreground">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: role.color }} />
              {stepId} · {step.kind === "decision" ? "Decision" : step.kind === "system" ? "System" : "Task"}
            </p>
            <h3 className="mt-0.5 text-lg font-semibold tracking-tight text-navy-900">{title}</h3>
            {intro && <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{intro}</p>}
          </div>
          <div className="rounded-lg border bg-card px-3 py-2 text-xs">
            <p className="font-semibold text-navy-900">{role.label}</p>
            <p className="text-muted-foreground">{c.holders[step.role].length ? c.holders[step.role].join(", ") : "Not yet assigned"}</p>
          </div>
        </div>
      </CardHeader>

      {active && !t.canEdit && (
        <div className="flex flex-wrap items-center gap-3 border-b bg-amber-50 px-6 py-2.5 text-xs text-amber-900">
          <Eye className="size-4 shrink-0" />
          <p className="flex-1">
            Read-only for you. You are acting as <b>{ACTOR_LABELS[t.actor]}</b>; this task belongs to <b>{waitingOn(t.state, c).map((r) => ROLES[r].label).join(" + ")}</b>.
          </p>
          {who && (
            <Button size="xs" variant="outline" onClick={() => t.setActor(who)}>
              Act as {ACTOR_NAMES[who]}
            </Button>
          )}
        </div>
      )}
      {!active && (
        <div className="flex items-center gap-2 border-b bg-muted/40 px-6 py-2 text-xs text-muted-foreground">
          <Lock className="size-3.5" /> This step is not the current task, so this is a record of what was captured.
        </div>
      )}

      <CardContent className="space-y-5 pt-5">
        <EditCtx.Provider value={t.canEdit}>
          <div className="min-w-0 space-y-5">{children}</div>
        </EditCtx.Provider>

      </CardContent>
      {active && !noFooter && (
        <div className="sticky bottom-0 z-10 space-y-3 rounded-b-xl border-t bg-card/95 px-6 py-3 backdrop-blur">
          {noteAction?.note && (
            <label className="block space-y-1 text-xs font-medium text-navy-800">
              {noteLabel ?? noteAction.note.label}
              {noteAction.note.required ? <span className="text-red-600"> *</span> : <span className="font-normal text-muted-foreground"> (optional)</span>}
              <textarea
                disabled={!t.canEdit}
                rows={2}
                className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30 disabled:opacity-60"
                value={note}
                onChange={(e) => t.set("note", e.target.value)}
              />
            </label>
          )}
          <ActionBar c={c} stepId={stepId} />
        </div>
      )}
    </Card>
  );
}

export function ActionBar({ c, stepId }: { c: GovCase; stepId: string }) {
  const t = useTask(c, stepId);
  const step = STEP_MAP[stepId];
  const typed = t.val<string>("note", "").trim();
  // Sending a review back: if no rationale was typed, use the comments left on the rejected assumptions.
  const composed = stepId === "A9" ? composeRejectNote(c) : "";
  const note = typed || composed;
  const blocked = (id: string) => {
    const a = step.actions.find((x) => x.id === id)!;
    // The same gates the engine enforces: whose turn it is, and open query Q8.
    const gate = whyCannotAct(t.state, c, t.actor, id);
    if (gate) return gate;
    if (a.note?.required && !note) return `${a.note.label} is required. Write it in the box above.`;
    return blockers(c, stepId, id);
  };
  const messages = step.actions.map((a) => ({ a, msg: blocked(a.id) })).filter((x) => x.msg);
  const primaryMsg = messages.find((m) => m.a.tone !== "reject")?.msg;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {step.actions.map((a) => (
          <Button
            key={a.id}
            variant={a.tone === "reject" ? "destructive" : a.tone === "neutral" ? "outline" : "default"}
            className="h-9"
            disabled={!t.canEdit || !!blocked(a.id)}
            onClick={() => t.act(c.forecastId, a.id, note || undefined)}
          >
            {a.label}
          </Button>
        ))}
        {t.canEdit && (
          <Button variant="ghost" className="ml-auto h-9 text-muted-foreground" onClick={() => t.fill(c.forecastId)} title="Fill this screen with sample data">
            <Wand2 /> Fill with demo data
          </Button>
        )}
      </div>
      {/* One live region, so a screen reader hears each change from blocked to ready. */}
      <div role="status" aria-live="polite">
        {t.canEdit && primaryMsg && (
          <p className="flex items-center gap-1.5 text-xs text-amber-800"><AlertTriangle aria-hidden="true" className="size-3.5" /> <span className="sr-only">Not ready: </span>{primaryMsg}</p>
        )}
        {t.canEdit && !primaryMsg && <p className="flex items-center gap-1.5 text-xs text-emerald-700"><CheckCircle2 aria-hidden="true" className="size-3.5" /> Ready to submit.</p>}
      </div>
    </div>
  );
}

// ---------- form pieces ----------

export function Field({ label, hint, required, children, className }: { label: string; hint?: string; required?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="text-xs font-medium text-navy-800">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </span>
      {children}
      {hint && <span className="block text-[11px] text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function TextInput({ value, onChange, placeholder, type = "text" }: { value: string | number; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  const edit = useEditable();
  return <input className={inputClass} type={type} value={value} placeholder={placeholder} disabled={!edit} onChange={(e) => onChange(e.target.value)} />;
}

export function TextArea({ value, onChange, placeholder, rows = 3 }: { value: string; onChange: (v: string) => void; placeholder?: string; rows?: number }) {
  const edit = useEditable();
  return (
    <textarea
      disabled={!edit}
      rows={rows}
      className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none transition-shadow focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function SelectInput({ value, onChange, options, placeholder }: { value: string; onChange: (v: string) => void; options: readonly string[]; placeholder?: string }) {
  const edit = useEditable();
  return (
    <select className={inputClass} disabled={!edit} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{placeholder ?? "Select…"}</option>
      {options.map((o) => (
        <option key={o} value={o}>{o}</option>
      ))}
    </select>
  );
}

export function ChipSelect({ options, value, onChange, max }: { options: { id: string; label: string; sub?: string }[]; value: string[]; onChange: (v: string[]) => void; max?: number }) {
  const edit = useEditable();
  const toggle = (id: string) => {
    if (value.includes(id)) onChange(value.filter((x) => x !== id));
    else if (!max || value.length < max) onChange([...value, id]);
  };
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o.id);
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            disabled={!edit}
            onClick={() => toggle(o.id)}
            className={cn("rounded-lg border px-3 py-1.5 text-left text-xs transition-colors disabled:cursor-not-allowed", on ? "border-navy-500 bg-navy-50 font-semibold text-navy-900" : "bg-card text-muted-foreground hover:border-navy-300")}
          >
            {o.label}
            {o.sub && <span className="block text-[10px] font-normal text-muted-foreground">{o.sub}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return <h4 className="text-[11px] font-semibold text-muted-foreground">{children}</h4>;
}

export function Facts({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((i) => (
        <div key={i.label} className="rounded-lg bg-muted/40 p-2.5">
          <dt className="text-[10px] font-semibold text-muted-foreground">{i.label}</dt>
          <dd className="mt-0.5 text-sm font-medium text-navy-900">{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Pill({ tone, children }: { tone: "ok" | "warn" | "bad" | "neutral"; children: React.ReactNode }) {
  const cls = { ok: "bg-emerald-100 text-emerald-800", warn: "bg-amber-100 text-amber-900", bad: "bg-red-100 text-red-800", neutral: "bg-muted text-muted-foreground" }[tone];
  return <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", cls)}>{children}</span>;
}

export { stepOf };
