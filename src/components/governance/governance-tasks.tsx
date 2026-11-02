"use client";

import Link from "next/link";
import { ArrowRight, Workflow } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useGovernance } from "./governance-store";
import { ACTOR_LABELS, tasksFor } from "@/lib/governance/engine";
import { PHASES, rolesFor, ROLES, type ActorId } from "@/lib/governance/flow";
import { getForecast } from "@/lib/forecast-data";
import type { PersonaSlug } from "@/lib/persona-data";

/** Governance-flow task queue for a persona, derived live from the governance engine. */
export function GovernanceTasks({ slug }: { slug: PersonaSlug }) {
  const { state, actor } = useGovernance();
  if (slug === "governance") return null;
  const tasks = tasksFor(state, actor as ActorId);
  const roles = rolesFor(actor, "afterL3").concat(rolesFor(actor, "beforeL3"));
  const uniqueRoles = [...new Set(roles)];

  return (
    <Card data-tour-id="governance-tasks" className="border-gold-300/70 bg-gold-50/40">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Workflow className="size-4 text-gold-700" /> Governance flow — your tasks
        </CardTitle>
        <CardDescription>
          {ACTOR_LABELS[actor]}
          {uniqueRoles.length > 0 && <> holds: {uniqueRoles.map((r) => ROLES[r].short).join(", ")}</>}
          {uniqueRoles.length === 0 && " has no step in the governance flow (read-only)."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {tasks.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing is waiting on you.</p>
        ) : (
          <ul className="divide-y">
            {tasks.map((t, i) => (
              <li key={`${t.forecastId}-${t.stepId}-${i}`}>
                <Link href={`/governance/${t.forecastId}`} className="flex items-center gap-3 py-2.5 text-sm hover:bg-white/60">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-navy-900">{t.title}</p>
                    <p className="truncate text-xs text-muted-foreground">{getForecast(t.forecastId)?.product} · {PHASES[t.phase].short} · {t.hint}</p>
                  </div>
                  <Badge variant={t.tone === "start" ? "outline" : "default"}>{t.tone === "start" ? "Optional" : "Action"}</Badge>
                  <ArrowRight className="size-4 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link href="/governance" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-navy-600 hover:underline">
          Open the governance flow <ArrowRight className="size-3" />
        </Link>
      </CardContent>
    </Card>
  );
}
