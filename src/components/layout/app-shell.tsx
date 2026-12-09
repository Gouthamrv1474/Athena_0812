import Link from "next/link";
import { Bell, CalendarClock, Search } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { SandozLockup, SandozLogo, AthenaLogo } from "./brand-mark";
import { PersonaSwitcher } from "./persona-switcher";
import { SidebarNav } from "./sidebar-nav";
import { DemoControls } from "./demo-controls";
import { TourStatusPill } from "@/components/tour/tour-status-pill";
import { CYCLE } from "@/lib/forecast-data";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[256px_1fr]">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-navy-900 focus:shadow-lg focus:ring-2 focus:ring-navy-500">Skip to main content</a>
      <aside aria-label="Sidebar" className="sticky top-0 hidden h-screen flex-col bg-sidebar text-sidebar-foreground lg:flex">
        <Link href="/" className="flex items-center border-b border-sidebar-border px-5 py-5">
          <SandozLockup subtitle="Forecasting platform" />
        </Link>
        <SidebarNav />
        <div className="border-t border-sidebar-border px-5 py-4 text-[11px] leading-relaxed text-navy-300">
          Powered by <span className="font-semibold text-gold-300">Chryselys</span>
          <br />
          Forecast IQ methodology
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b bg-background/85 px-5 backdrop-blur lg:px-8">
          <Link href="/" className="flex items-center gap-2 lg:hidden">
            <SandozLogo tone="dark" className="text-sm" />
            <span className="h-6 w-px bg-navy-900/25" />
            <AthenaLogo tone="dark" className="h-7" />
          </Link>
          <div className="relative hidden max-w-sm flex-1 md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              aria-label="Search forecasts"
              placeholder="Search products, indications, forecasts"
              className="h-9 w-full rounded-lg border bg-card pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/40"
            />
          </div>
          <div className="ml-auto flex items-center gap-4">
            <div className="hidden items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-xs text-muted-foreground xl:flex">
              <CalendarClock className="size-3.5 text-gold-600" />
              <span className="font-medium text-foreground">{CYCLE.name}</span>
              <span>· {CYCLE.daysLeft} days left</span>
            </div>
            <button aria-label="Notifications" className="relative rounded-lg p-2 text-muted-foreground hover:bg-muted">
              <Bell className="size-4" />
              <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-gold-500 ring-2 ring-background" />
            </button>
            <TourStatusPill />
            <DemoControls />
            <PersonaSwitcher />
          </div>
        </header>
        <main id="main-content" tabIndex={-1} className="flex-1 px-5 py-8 outline-none lg:px-8">{children}</main>
      </div>
    </div>
  );
}
