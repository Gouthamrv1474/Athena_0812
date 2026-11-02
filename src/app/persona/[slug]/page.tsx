import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { PERSONAS, getPersona, type PersonaSlug } from "@/lib/persona-data";
import { AccountableDashboard } from "@/components/persona/dashboards/accountable-dashboard";
import { FcCoeDashboard } from "@/components/persona/dashboards/fc-coe-dashboard";
import { RegionDashboard } from "@/components/persona/dashboards/region-dashboard";
import { CountryDashboard } from "@/components/persona/dashboards/country-dashboard";
import { StakeholdersDashboard } from "@/components/persona/dashboards/stakeholders-dashboard";
import { GovernanceDashboard } from "@/components/persona/dashboards/governance-dashboard";
import { AudienceDashboard } from "@/components/persona/dashboards/audience-dashboard";
import { cn } from "@/lib/utils";
import { GovernanceTasks } from "@/components/governance/governance-tasks";

// Opt segment out of Next.js Cache Components instant shell validation
export const instant = false;

export function generateStaticParams() {
  return PERSONAS.map((p) => ({ slug: p.slug }));
}

export default async function PersonaDashboard({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const persona = getPersona(slug);
  if (!persona) notFound();

  const Icon = persona.icon;

  const renderBespokeDashboard = (personaSlug: PersonaSlug) => {
    switch (personaSlug) {
      case "accountable":
        return <AccountableDashboard />;
      case "fc-coe":
        return <FcCoeDashboard />;
      case "region":
        return <RegionDashboard />;
      case "country":
        return <CountryDashboard />;
      case "stakeholders":
        return <StakeholdersDashboard />;
      case "governance":
        return <GovernanceDashboard />;
      case "audience":
        return <AudienceDashboard />;
      default:
        return null;
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl space-y-6 pb-12">
        {/* Streamlined Header: One-liner context without redundant wall-of-text */}
        <div className="flex flex-col justify-between gap-4 border-b border-border/60 pb-5 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs text-muted-foreground"
            >
              <Link href="/" className="hover:text-navy-500">
                ATHENA
              </Link>
              <ChevronRight className="size-3" />
              <Link href="/persona" className="hover:text-navy-500">
                Roles &amp; Personas
              </Link>
              <ChevronRight className="size-3" />
              <span className="font-medium text-foreground">{persona.shortLabel}</span>
            </nav>

            <div className="flex flex-wrap items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-navy-800 text-gold-300 shadow-xs ring-1 ring-white/10">
                <Icon className="size-5" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold tracking-tight text-navy-900 sm:text-2xl">
                    {persona.name}
                  </h1>
                  <span
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                      persona.colorScheme.badgeBg
                    )}
                  >
                    {persona.shortLabel}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {persona.purpose}
                </p>
              </div>
            </div>
          </div>

          {/* Active Demo Persona Badge */}
          <div className="flex shrink-0 items-center gap-2.5 rounded-xl border border-border/80 bg-card px-3 py-2 shadow-xs">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-navy-800 text-xs font-bold text-gold-300">
              {persona.representativeUser.initials}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Simulating Role
                </span>
                <span className="size-1.5 rounded-full bg-emerald-500" />
              </div>
              <p className="truncate text-xs font-bold text-navy-900">
                {persona.representativeUser.name}
              </p>
            </div>
          </div>
        </div>

        {persona.disabledReason && (
          <div className="rounded-lg border border-dashed border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <span className="font-semibold">Disabled persona.</span> {persona.disabledReason}
          </div>
        )}

        <GovernanceTasks slug={persona.slug} />

        {/* Earlier role dashboard (memo-era), kept separate from the SME governance flow above */}
        <section aria-labelledby="legacy-dashboard" className="space-y-4 border-t pt-6">
          <div>
            <h2 id="legacy-dashboard" className="text-sm font-semibold uppercase tracking-wider text-navy-700">
              Role dashboard — earlier view
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Built from the high-level process memo before the SME governance flow. Escalation and threshold content here is not part of the SME flow above and is pending reconciliation.
            </p>
          </div>
          {renderBespokeDashboard(persona.slug)}
        </section>
      </div>
    </AppShell>
  );
}
