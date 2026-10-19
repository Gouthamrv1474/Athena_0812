import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/forecast/status-badge";
import { LifecycleTable } from "@/components/persona/lifecycle-table";
import { RoleList } from "@/components/persona/role-list";
import { getForecast } from "@/lib/forecast-data";
import { PERSONAS, PERSONA_ACTIONS, PERSONA_KPIS, STAGE_LABELS, getPersona } from "@/lib/persona-data";

export function generateStaticParams() {
  return PERSONAS.map((p) => ({ slug: p.slug }));
}

export default async function PersonaDashboard({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const persona = getPersona(slug);
  if (!persona) notFound();

  const Icon = persona.icon;
  const kpis = PERSONA_KPIS[persona.slug];
  const actions = PERSONA_ACTIONS[persona.slug];

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl space-y-8">
        <div>
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
            <Link href="/" className="hover:text-navy-500">Dashboard</Link>
            <ChevronRight className="size-3" />
            <Link href="/persona" className="hover:text-navy-500">Personas</Link>
            <ChevronRight className="size-3" />
            <span className="text-foreground">{persona.shortLabel}</span>
          </nav>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-navy-800 text-gold-300">
              <Icon className="size-5" />
            </span>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-navy-800">{persona.name}</h1>
              <p className="mt-0.5 max-w-2xl text-sm text-muted-foreground">{persona.purpose}</p>
            </div>
          </div>
          {persona.whoAreThey && (
            <p className="mt-2 text-xs text-muted-foreground">
              <span className="font-semibold text-navy-700">Who are they? </span>
              {persona.whoAreThey}
            </p>
          )}
        </div>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map((k) => (
            <Card key={k.label} className="gap-1 py-5">
              <CardContent className="px-5">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{k.label}</p>
                <p className="tabular mt-2 text-3xl font-semibold tracking-tight text-navy-800">{k.value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{k.note}</p>
              </CardContent>
            </Card>
          ))}
        </section>

        <section className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Action queue</CardTitle>
              <CardDescription>Items in the current forecast cycle needing your attention</CardDescription>
            </CardHeader>
            <CardContent className="px-0">
              <ul className="divide-y">
                {actions.map((a, i) => {
                  const forecast = getForecast(a.forecastId);
                  return (
                    <li key={i} className="flex items-start gap-3 px-6 py-3 first:pt-0 last:pb-0">
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-gold-500" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm">
                          {forecast ? (
                            <Link href={`/forecast/${forecast.id}/${forecast.currentStep}`} className="font-medium text-navy-800 hover:underline">
                              {forecast.product}
                            </Link>
                          ) : (
                            <span className="font-medium text-navy-800">{a.forecastId}</span>
                          )}{" "}
                          <span className="text-muted-foreground">— {a.task}</span>
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {STAGE_LABELS[a.stage]}
                          {a.due ? ` · Due ${a.due}` : ""}
                        </p>
                      </div>
                      {forecast && <StatusBadge status={forecast.status} />}
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Role profile</CardTitle>
              <CardDescription>From the Roles &amp; Responsibilities guide</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <RoleList label="Core accountabilities" items={persona.accountabilities} />
              <RoleList label="Decision rights" items={persona.decisionRights} />
              <RoleList label="Main interactions" items={persona.mainInteractions} />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Lifecycle emphasis</p>
                <p className="mt-1.5 text-sm leading-relaxed">{persona.lifecycleEmphasis}</p>
              </div>
            </CardContent>
          </Card>
        </section>

        <Card>
          <CardHeader>
            <CardTitle>Responsibilities by lifecycle stage</CardTitle>
            <CardDescription>Your role (highlighted) alongside others across the forecasting lifecycle</CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <LifecycleTable highlight={persona.slug} />
          </CardContent>
        </Card>

        <section className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Key inputs</CardTitle>
            </CardHeader>
            <CardContent>
              <RoleList label="Received" items={persona.keyInputs} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Key outputs</CardTitle>
            </CardHeader>
            <CardContent>
              <RoleList label="Produced" items={persona.keyOutputs} />
            </CardContent>
          </Card>
        </section>
      </div>
    </AppShell>
  );
}
