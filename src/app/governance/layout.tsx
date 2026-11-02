import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { GovernanceNav } from "@/components/governance/governance-nav";
import { TourProvider } from "@/components/tour/tour-context";
import { TourPanel } from "@/components/tour/tour-panel";

export default function GovernanceLayout({ children }: { children: React.ReactNode }) {
  return (
    <TourProvider>
    <AppShell>
      <div className="mx-auto max-w-[1400px] space-y-6 pb-12">
        <div>
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Link href="/" className="hover:text-navy-500">ATHENA</Link>
            <ChevronRight className="size-3" />
            <span className="font-medium text-foreground">Forecast governance</span>
          </nav>
          <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-gold-700">ATHENA Forecast Governance</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">Governance flow</h1>
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            The SME skeletal flow as a working journey. Lanes are platform roles, not organisational levels. Pick who you are acting as and move a forecast through Initial, Before L-3 and After L-3.
          </p>
        </div>
        <GovernanceNav />
        {children}
      </div>
    </AppShell>
    <TourPanel />
    </TourProvider>
  );
}
