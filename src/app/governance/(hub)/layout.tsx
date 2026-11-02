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
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-navy-900">Forecast governance</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Each step of the SME flow is a working screen for the role that owns it. Choose who you are acting as, or follow the guided walkthrough.</p>
        </div>
        <GovernanceNav />
        {children}
      </div>
    </AppShell>
    <TourPanel />
    </TourProvider>
  );
}
