"use client";

import Link from "next/link";
import { AlertCircle, ArrowRight, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OPEN_QUERIES } from "@/lib/governance/open-queries";
import { ROLES, STEP_MAP } from "@/lib/governance/flow";
import { archetypeLabel, overrideFor, type ArchetypeId } from "@/lib/governance/archetypes";

export function StepDetail({ stepId, archetype }: { stepId: string; archetype: ArchetypeId }) {
  const step = STEP_MAP[stepId];
  if (!step) return null;
  const role = ROLES[step.role];
  const override = overrideFor(archetype, step.id);
  const query = step.openQuery ? OPEN_QUERIES.find((q) => q.id === step.openQuery) : undefined;
  const nexts = step.actions.filter((a) => a.to !== "end");
  const ends = step.actions.some((a) => a.to === "end");

  return (
    <Card className="h-fit">
      <CardHeader className="pb-2">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 size-3 shrink-0 rounded-full" style={{ backgroundColor: role.color }} />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {step.id} · {step.kind === "optional" ? "Case by case" : step.kind}
            </p>
            <CardTitle className="mt-0.5">{step.label}</CardTitle>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p className="text-muted-foreground">{step.detail}</p>
        <dl className="space-y-2 text-xs">
          <div>
            <dt className="font-semibold text-navy-800">Platform role</dt>
            <dd className="text-muted-foreground">{role.label}</dd>
          </div>
          <div>
            <dt className="font-semibold text-navy-800">Held by in this phase</dt>
            <dd className="text-muted-foreground">{role.heldBy[step.phase]}</dd>
          </div>
          {step.also && (
            <div>
              <dt className="font-semibold text-navy-800">Also authorised</dt>
              <dd className="text-muted-foreground">Authorised stakeholders and Region can raise the request</dd>
            </div>
          )}
          {(nexts.length > 0 || ends) && (
            <div>
              <dt className="font-semibold text-navy-800">Next</dt>
              <dd className="mt-1 space-y-1 text-muted-foreground">
                {nexts.map((a) => (
                  <p key={a.id} className="flex items-center gap-1.5">
                    <ArrowRight className="size-3" /> {a.label} → <span className="font-semibold text-navy-800">{a.to}</span>
                  </p>
                ))}
                {ends && <p className="flex items-center gap-1.5"><ArrowRight className="size-3" /> Cycle ends</p>}
              </dd>
            </div>
          )}
        </dl>

        {query && (
          <div className="rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-xs text-yellow-950">
            <p className="flex items-center gap-1.5 font-semibold"><AlertCircle className="size-3.5" /> Open query {query.id}: {query.title}</p>
            <p className="mt-1">{query.question}</p>
            <p className="mt-1.5 text-yellow-900"><span className="font-semibold">Demo assumes:</span> {query.demoDefault}</p>
            <Link href="/governance/open-queries" className="mt-1.5 inline-block font-medium underline">All open queries</Link>
          </div>
        )}

        <div className="rounded-lg border bg-muted/40 p-3 text-xs">
          <p className="flex items-center gap-1.5 font-semibold text-navy-800">
            <Info className="size-3.5" /> Archetype: <Badge variant="outline">{archetypeLabel(archetype)}</Badge>
          </p>
          {override ? (
            <p className="mt-1.5 text-muted-foreground">{override.differs}</p>
          ) : (
            <p className="mt-1.5 text-muted-foreground">Follows the skeleton. No archetype-specific difference recorded yet (the SME archetype sheets are blank).</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
