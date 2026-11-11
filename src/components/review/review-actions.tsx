"use client";

import { useState } from "react";
import { Check, MessageSquarePlus, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatTimestamp } from "@/lib/display";
import type { ReviewContribution, ReviewDecision } from "@/lib/review-data";

type Props = {
  id: string;
  label: string;
  /** Team notes are closed once the version is submitted, decided or historical. */
  locked: boolean;
  canDecide: boolean;
  submitted: boolean;
  decision?: ReviewDecision;
  contributions: ReviewContribution[];
  /** Approver decisions are only offered when the whole change is in view. */
  decisionEnabled?: boolean;
  showStatus?: boolean;
  approveLabel?: string;
  rejectLabel?: string;
  onDecision?: (status: ReviewDecision["status"], reason: string) => boolean | undefined;
  onContribute: (reason: string) => boolean | undefined;
};

export function decisionLabel(decision: ReviewDecision | undefined, submitted: boolean) {
  return decision?.status === "Accepted" ? "Approved" : decision?.status === "Sent back" ? "Rejected" : submitted ? "Awaiting Approver decision" : "Awaiting submission";
}

/** Review notes, plus Approver approve/reject, for one table, structural change or scope section. */
export function ReviewActions({ id, label, locked, canDecide, submitted, decision, contributions, decisionEnabled = true, showStatus = true, approveLabel = "Approve", rejectLabel = "Reject", onDecision, onContribute }: Props) {
  const [mode, setMode] = useState<"send-back" | "contribute" | null>(null);
  const [reason, setReason] = useState("");
  const canAct = canDecide && decisionEnabled && !decision && !!onDecision;
  return <div className="space-y-3">
    {contributions.length > 0 && <div className="space-y-2"><h4 className="text-sm font-bold text-[var(--review-ink)]">Team notes</h4>{contributions.map((item) => <div key={item.id} className="rounded-lg border bg-card p-3"><p className="text-sm font-bold">{item.by} <span className="font-normal text-muted-foreground">· {item.specialty} · {formatTimestamp(item.at)}</span></p><p className="mt-1 text-sm text-[var(--review-ink)]">{item.reason}</p></div>)}</div>}
    {decision && <div className="rounded-lg border bg-card p-3 text-sm"><p className="font-bold">{decision.status === "Accepted" ? "Approved" : "Rejected"} by Approver {decision.by} · {formatTimestamp(decision.at)}</p>{decision.reason && <p className="mt-1 text-muted-foreground">{decision.reason}</p>}</div>}
    {canDecide && !decisionEnabled && !decision && <p className="text-sm text-muted-foreground">The Approver decision applies to the whole table. Select All markets to approve or reject it.</p>}
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-sm text-muted-foreground">{showStatus ? decisionLabel(decision, submitted) : ""}</span>
      <div className="flex flex-wrap gap-2">
        {!locked && <Button variant="ghost" onClick={() => { setMode("contribute"); setReason(""); }}><MessageSquarePlus /> Add note</Button>}
        {canAct && <><Button variant="outline" onClick={() => { setMode("send-back"); setReason(""); }}><Undo2 /> {rejectLabel}</Button><Button onClick={() => onDecision?.("Accepted", "")}><Check /> {approveLabel}</Button></>}
      </div>
    </div>
    {mode && (mode === "contribute" ? !locked : canAct) && <form className="space-y-3 rounded-lg border border-[var(--review-line)] bg-[var(--review-pale)] p-4" onSubmit={(event) => {
      event.preventDefault();
      const saved = mode === "contribute" ? onContribute(reason) : onDecision?.("Sent back", reason);
      if (saved) { setMode(null); setReason(""); }
    }}>
      <label htmlFor={`reason-${id}`} className="block text-sm font-bold">{mode === "contribute" ? `Note · ${label}` : `Why is "${label}" rejected?`}</label>
      <p className="text-sm text-muted-foreground">Your name, the time and this text are recorded in the selected version.</p>
      <textarea autoFocus required maxLength={1000} id={`reason-${id}`} rows={3} value={reason} onChange={(event) => setReason(event.target.value)} className="w-full rounded-lg border bg-card p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[var(--review-blue)]" placeholder="Explain what changed or what needs attention, and why" />
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setMode(null)}>Cancel</Button><Button type="submit" disabled={!reason.trim()}>{mode === "contribute" ? "Save note" : "Record rejection"}</Button></div>
    </form>}
  </div>;
}
