"use client";

import { useState } from "react";
import { Check, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatTimestamp } from "@/lib/display";
import type { ReviewDecision } from "@/lib/review-model";

export type DecisionHandlers = {
  submitted: boolean;
  /** Only the Global head / Approver, on a submitted version that is not yet decided. */
  canDecide: boolean;
  decisions: Record<string, ReviewDecision>;
  onDecide: (id: string, status: ReviewDecision["status"], reason: string) => boolean | undefined;
};

export const decisionText = (decision: ReviewDecision | undefined, submitted: boolean) => decision?.status ?? (submitted ? "Awaiting Global head / Approver decision" : "Not submitted");
export const decisionTone = (label: string) => label === "Approved" ? "bg-emerald-100 text-emerald-900" : label === "Rejected" ? "bg-red-100 text-red-900" : label === "Awaiting Global head / Approver decision" ? "bg-indigo-100 text-indigo-900" : "bg-slate-100 text-slate-700";

export function StatusPill({ decision, submitted }: { decision?: ReviewDecision; submitted: boolean }) {
  const label = decisionText(decision, submitted);
  return <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap", decisionTone(label))}>{label}</span>;
}

/** Global head / Approver approve / reject for one item. A rejection needs a reason; team members see the status only. */
export function ItemDecision({ id, label, handlers }: { id: string; label: string; handlers: DecisionHandlers }) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const decision = handlers.decisions[id];
  const canAct = handlers.canDecide && !decision;
  return <div className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="flex flex-wrap items-center gap-2"><StatusPill decision={decision} submitted={handlers.submitted} />
        {decision && <span className="text-sm text-muted-foreground">{decision.by} · {formatTimestamp(decision.at)}{decision.reason ? ` · ${decision.reason}` : ""}</span>}</span>
      {canAct && <span className="flex gap-2"><Button variant="outline" onClick={() => { setRejecting(true); setReason(""); }}><Undo2 /> Reject</Button><Button onClick={() => handlers.onDecide(id, "Approved", "")}><Check /> Approve</Button></span>}
    </div>
    {rejecting && canAct && <form className="space-y-3 rounded-lg border bg-[var(--review-pale)] p-4" onSubmit={(event) => { event.preventDefault(); if (handlers.onDecide(id, "Rejected", reason)) { setRejecting(false); setReason(""); } }}>
      <label htmlFor={`reject-${id}`} className="block text-sm font-bold">Why is “{label}” rejected?</label>
      <textarea autoFocus required maxLength={1000} id={`reject-${id}`} rows={3} value={reason} onChange={(event) => setReason(event.target.value)} className="w-full rounded-lg border bg-card p-3 text-sm" />
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setRejecting(false)}>Cancel</Button><Button type="submit" variant="destructive" disabled={!reason.trim()}>Record rejection</Button></div>
    </form>}
  </div>;
}
