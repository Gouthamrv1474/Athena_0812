"use client";

import { AlertCircle, ArrowRight, CheckCircle2, Circle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useGovernance } from "../governance-store";
import { ACTOR_LABELS, canAct, type GovCase } from "@/lib/governance/engine";
import { OPEN_QUERIES } from "@/lib/governance/open-queries";
import { ROLES, STEP_MAP } from "@/lib/governance/flow";
import { requirements } from "@/lib/governance/step-rules";
import { STEP_GUIDE } from "@/lib/governance/step-guide";
import { cn } from "@/lib/utils";

function Heading({ children }: { children: React.ReactNode }) {
  return <h4 className="text-[11px] font-semibold text-muted-foreground">{children}</h4>;
}

/** Where an action leads, following system steps (which run automatically). */
function destination(c: GovCase, to: string): string {
  if (to === "end") return "The cycle ends";
  let step = STEP_MAP[to];
  let prefix = "";
  while (step.kind === "system") {
    prefix = step.effect === "publish" ? "Version published in Athena, then " : step.effect === "archive" ? "Archived in SANITY, then " : "Countries notified automatically, then ";
    const next = step.actions[0].to;
    if (next === "end") return step.effect === "archive" ? "Archived in SANITY; the cycle ends" : "The cycle ends";
    step = STEP_MAP[next];
  }
  const who = c.holders[step.role].length ? c.holders[step.role][0] : ROLES[step.role].label;
  return `${prefix}${step.id} · ${step.label} (${who})`;
}

/** The right-hand guide on every task screen: why it exists, what must be true to submit, and who gets it next. */
export function TaskGuide({ c }: { c: GovCase }) {
  const { state, actor } = useGovernance();
  const step = c.stepId ? STEP_MAP[c.stepId] : null;
  if (!step) return null;
  const guide = STEP_GUIDE[step.id];
  const can = canAct(state, c, actor);
  const query = step.openQuery ? OPEN_QUERIES.find((q) => q.id === step.openQuery) : undefined;
  const hs = c.handshake;

  const groups = step.id === "A10"
    ? [{ label: "To complete the handshake", items: [{ label: "Global confirms with a rationale", ok: hs.global }, { label: "Region confirms with a rationale", ok: hs.region }] }]
    : step.actions.map((a) => ({ label: step.actions.length > 1 ? a.label : "Before you submit", items: requirements(c, step.id, a.id).map((r) => ({ label: r.label, ok: r.ok })) })).filter((g) => g.items.length > 0);

  return (
    <Card>
      <CardContent className="space-y-4 py-5 text-sm">
        <div className="space-y-1">
          <Heading>About this step</Heading>
          <p className="text-muted-foreground">{guide?.purpose ?? step.detail}</p>
          {guide?.tip && <p className="rounded-lg bg-gold-50 p-2 text-xs text-gold-900">{guide.tip}</p>}
        </div>

        <div className="space-y-1">
          <Heading>Who does this</Heading>
          <p className="text-navy-900"><b>{ROLES[step.role].label}</b></p>
          <p className="text-xs text-muted-foreground">{c.holders[step.role].join(", ") || "Not yet assigned"}</p>
          <p className={cn("flex items-center gap-1.5 text-xs font-medium", can ? "text-emerald-700" : "text-amber-800")}>
            {can ? <><CheckCircle2 className="size-3.5" /> You can act as {ACTOR_LABELS[actor]}</> : <><AlertCircle className="size-3.5" /> Read-only: you are acting as {ACTOR_LABELS[actor]}</>}
          </p>
        </div>

        {groups.map((g) => (
          <div key={g.label} className="space-y-1.5">
            <Heading>{g.label}</Heading>
            <ul className="space-y-1">
              {g.items.map((it) => (
                <li key={it.label} className={cn("flex items-start gap-2 text-xs", it.ok ? "text-emerald-800" : "text-muted-foreground")}>
                  {it.ok ? <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" /> : <Circle className="mt-0.5 size-3.5 shrink-0" />} {it.label}
                </li>
              ))}
            </ul>
          </div>
        ))}

        {(step.actions.length > 0) && (
          <div className="space-y-1.5">
            <Heading>What happens next</Heading>
            <ul className="space-y-1.5 text-xs">
              {step.actions.map((a) => (
                <li key={a.id} className="flex items-start gap-2 text-muted-foreground">
                  <ArrowRight className="mt-0.5 size-3.5 shrink-0 text-gold-600" />
                  <span><b className="text-navy-900">{a.label}:</b> {destination(c, a.to)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {query && (
          <div className="rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-xs text-yellow-950">
            <p className="font-semibold">Open query {query.id}: {query.title}</p>
            <p className="mt-1 text-yellow-900"><b>Demo assumes:</b> {query.inDemo}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
