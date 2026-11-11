import Link from "next/link";
import { Bell, CalendarClock, Search } from "lucide-react";
import { BrandMark } from "./brand-mark";
import { PersonaSwitcher } from "./persona-switcher";
import { SidebarNav } from "./sidebar-nav";
import { TourStatusPill } from "@/components/tour/tour-status-pill";
import { CYCLE } from "@/lib/forecast-data";
import styles from "./app-shell.module.css";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${styles.shell} min-h-screen bg-background lg:grid lg:grid-cols-[256px_1fr]`}>
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex">
        <Link href="/" aria-label="Sandoz Athena home" className="flex flex-col items-start gap-2 border-b border-sidebar-border px-6 py-6 text-white">
          <BrandMark />
          <div className="leading-tight">
            <p className="text-sm font-bold text-white">Athena <span className="ml-2 border-l border-white/30 pl-2 text-xs font-normal text-[#c5cfd9]">Forecast studio</span></p>
          </div>
        </Link>
        <SidebarNav />
        <div className="border-t border-sidebar-border px-6 py-4 text-[11px] leading-relaxed text-[#c5cfd9]">
          Powered by <span className="font-semibold text-white">Chryselys</span>
          <br />
          Forecast IQ methodology
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex h-20 items-center gap-4 border-b border-t-4 border-t-primary bg-[#f3f0e9] px-5 lg:px-8">
          <Link href="/" className="flex items-center gap-2 lg:hidden">
            <BrandMark className="w-36" />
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
            <div title={`Cycle snapshot as of ${CYCLE.asOf}`} className="hidden items-center gap-2 rounded-full border bg-card px-3 py-1.5 text-xs text-muted-foreground sm:flex">
              <CalendarClock className="size-3.5 text-primary" />
              <span className="font-medium text-foreground">{CYCLE.name}</span>
              <span>· {CYCLE.daysLeft} days left</span>
            </div>
            <button aria-label="Notifications" className="relative rounded-lg p-2 text-muted-foreground hover:bg-muted">
              <Bell className="size-4" />
              <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-primary ring-2 ring-background" />
            </button>
            <TourStatusPill />
            <PersonaSwitcher />
          </div>
        </header>
        <main className="flex-1 px-5 py-8 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
