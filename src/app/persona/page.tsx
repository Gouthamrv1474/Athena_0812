import Link from "next/link";
import { ArrowRight, ChevronRight, ShieldCheck, UserCheck } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LifecycleTable } from "@/components/persona/lifecycle-table";
import { RaciLegend } from "@/components/persona/raci-legend";
import { PERSONAS } from "@/lib/persona-data";
import { cn } from "@/lib/utils";

export default function PersonaHub() {
  return (
    <AppShell>
      <div className="mx-auto max-w-7xl space-y-8 pb-12">
        {/* Header */}
        <div className="flex flex-col gap-2">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Link href="/" className="hover:text-navy-500">ATHENA</Link>
            <ChevronRight className="size-3" />
            <span className="font-medium text-foreground">Roles &amp; Governance Personas</span>
          </nav>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gold-700">
                ATHENA Roles &amp; Responsibilities Architecture
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
                Persona Dashboards &amp; Mandates
              </h1>
              <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                Role-specific operational views of the ATHENA forecasting platform based on Section 3 &amp; 4 of the
                Roles &amp; Responsibilities guide. Select a persona below or use the profile switcher in the top right
                to simulate how each role interacts with forecasts, approvals, and escalations.
              </p>
            </div>
          </div>
        </div>

        {/* 6 Persona Cards */}
        <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {PERSONAS.map((p) => {
            const Icon = p.icon;
            return (
              <Link key={p.slug} href={`/persona/${p.slug}`} className="group block focus-visible:outline-none">
                <Card className={cn(
                  "relative h-full overflow-hidden border-border/80 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-gold-400 group-hover:shadow-md",
                  p.colorScheme.borderAccent,
                  "border-l-4"
                )}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-navy-800 text-gold-300 shadow-xs">
                        <Icon className="size-5" />
                      </span>
                      <span className={cn(
                        "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                        p.colorScheme.badgeBg
                      )}>
                        {p.shortLabel}
                      </span>
                    </div>

                    <div className="mt-2 space-y-1">
                      <CardTitle className="text-base font-semibold text-navy-900 group-hover:text-navy-700">
                        {p.name}
                      </CardTitle>
                      <p className="text-xs font-medium text-navy-600 line-clamp-1">
                        {p.roleTitle}
                      </p>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4 pt-0">
                    <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                      {p.purpose}
                    </p>

                    <div className="rounded-lg bg-muted/60 p-2.5 text-xs">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Demo Representative
                      </p>
                      <p className="mt-0.5 font-semibold text-navy-900">
                        {p.representativeUser.name}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {p.representativeUser.department}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-1 text-xs">
                      <span className="font-medium text-muted-foreground">
                        {p.accountabilities.length} Core Accountabilities
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-gold-700 group-hover:text-gold-800 group-hover:underline">
                        Open dashboard <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </section>

        {/* Full Lifecycle RACI Table */}
        <Card className="border-border/80 shadow-xs">
          <CardHeader>
            <CardTitle className="text-lg text-navy-900">Full Forecast Lifecycle Matrix</CardTitle>
            <CardDescription>
              End-to-end responsibilities across the forecasting lifecycle, from initial forecast creation through Before L-3 and From L-3 (section 4 of the guide)
            </CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto px-0">
            <LifecycleTable />
          </CardContent>
        </Card>

        {/* Shared reference: working definitions & glossary */}
        <RaciLegend />
      </div>
    </AppShell>
  );
}
