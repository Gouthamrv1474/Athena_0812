import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LifecycleTable } from "@/components/persona/lifecycle-table";
import { PERSONAS } from "@/lib/persona-data";

export default function PersonaHub() {
  return (
    <AppShell>
      <div className="mx-auto max-w-7xl space-y-8">
        <div>
          <p className="text-sm font-medium text-gold-700">ATHENA roles &amp; responsibilities</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-navy-800">Persona dashboards</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Dummy, role-specific views of the ATHENA forecasting workflow, built from the Roles &amp; Responsibilities
            guide. Pick a persona to see what they own at each stage of the lifecycle.
          </p>
        </div>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {PERSONAS.map((p) => {
            const Icon = p.icon;
            return (
              <Link key={p.slug} href={`/persona/${p.slug}`} className="group block">
                <Card className="h-full transition-shadow group-hover:shadow-md group-hover:ring-navy-200">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-navy-800 text-gold-300">
                        <Icon className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <CardTitle>{p.shortLabel}</CardTitle>
                        <CardDescription className="truncate">{p.name}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="line-clamp-3 text-sm text-muted-foreground">{p.purpose}</p>
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-navy-500 group-hover:underline">
                      Open dashboard <ArrowRight className="size-3.5" />
                    </span>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </section>

        <Card>
          <CardHeader>
            <CardTitle>Full lifecycle matrix</CardTitle>
            <CardDescription>Who does what, from initial forecast creation through L-3 and beyond (section 4 of the guide)</CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <LifecycleTable />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
