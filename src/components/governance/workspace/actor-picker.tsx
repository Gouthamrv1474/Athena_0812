"use client";

import * as React from "react";
import { Check, ChevronDown } from "lucide-react";
import { useGovernance } from "../governance-store";
import { ACTIVE_ACTORS, ACTOR_LABELS, ACTOR_NAMES, canAct, type GovCase } from "@/lib/governance/engine";
import type { ActorId } from "@/lib/governance/flow";
import { cn } from "@/lib/utils";

export const initials = (name: string) => name.split(" ").filter((w) => /^[A-Z]/.test(w) && w !== "Dr.").map((w) => w[0]).slice(0, 2).join("");

/** "Who am I right now": the whole workflow is seen and acted on from this person's seat. */
export function ActorPicker({ c }: { c?: GovCase }) {
  const { state, actor, setActor } = useGovernance();
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const pick = (a: ActorId) => {
    setActor(a);
    setOpen(false);
  };

  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open} className="flex items-center gap-2.5 rounded-full border bg-card py-1 pl-1 pr-3 text-left shadow-xs hover:border-gold-400">
        <span className="flex size-8 items-center justify-center rounded-full bg-navy-800 text-xs font-bold text-gold-300">{initials(ACTOR_NAMES[actor])}</span>
        <span className="leading-tight">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Acting as</span>
          <span className="block text-xs font-semibold text-navy-900">{ACTOR_NAMES[actor]} · {ACTOR_LABELS[actor]}</span>
        </span>
        <ChevronDown className={cn("size-3.5 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <ul role="menu" className="absolute right-0 z-50 mt-2 w-80 space-y-0.5 rounded-xl border bg-popover p-1.5 shadow-xl">
          {ACTIVE_ACTORS.map((a) => {
            const turn = c ? !!c.stepId && canAct(state, c, a) : false;
            return (
              <li key={a}>
                <button type="button" role="menuitem" onClick={() => pick(a)} className={cn("flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-muted", a === actor && "bg-muted")}>
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-navy-800 text-xs font-bold text-gold-300">{initials(ACTOR_NAMES[a])}</span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block text-xs font-semibold text-navy-900">{ACTOR_NAMES[a]}</span>
                    <span className="block text-[11px] text-muted-foreground">{ACTOR_LABELS[a]}</span>
                  </span>
                  {turn && <span className="rounded-full bg-gold-100 px-2 py-0.5 text-[10px] font-semibold text-gold-800">Your turn</span>}
                  {a === actor && <Check className="size-4 text-navy-700" />}
                </button>
              </li>
            );
          })}
          <li className="px-2.5 py-1.5 text-[11px] text-muted-foreground">Governance Board is not part of the SME flow and is disabled in this demo.</li>
        </ul>
      )}
    </div>
  );
}
