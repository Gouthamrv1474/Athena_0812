"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  ClipboardCheck,
  FileStack,
  LayoutDashboard,
  Presentation,
  Lightbulb,
  ShieldCheck,
  SlidersHorizontal,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

/** `match`: the path contains it. `not`: and does not contain this (so Forecasts is not lit on Results). */
type Item = { label: string; href?: string; icon: LucideIcon; match?: string; not?: string };

const WORKSPACE: Item[] = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Demos", href: "/demos", icon: Presentation, match: "/demos" },
  { label: "Forecasts", href: "/forecast/sdz-ustekinumab/scope", icon: FileStack, match: "/forecast", not: "/results" },
  { label: "Assign Co-owners", href: "/forecast/new/assign-co-owners", icon: UserPlus, match: "/assign-co-owners" },
  { label: "Review", href: "/review", icon: ClipboardCheck, match: "/review" },
  { label: "Personas", href: "/persona", icon: Users, match: "/persona" },
];
const ANALYSE: Item[] = [
  { label: "Results", href: "/forecast/sdz-ustekinumab/results", icon: BarChart3, match: "/results" },
  { label: "Scenario comparison", href: "/scenario-comparison", icon: BarChart3 },
  { label: "Sensitivity analysis", href: "/sensitivity-analysis", icon: Activity },
  { label: "Simulator", href: "/forecast/sdz-ustekinumab/outputs?tab=simulator", icon: SlidersHorizontal },
  { label: "Key insights", href: "/forecast/sdz-ustekinumab/outputs?tab=insights", icon: Lightbulb },
];
const ADMIN: Item[] = [
  { label: "Governance", href: "/governance", icon: ShieldCheck, match: "/governance" },
  { label: "Country configuration", href: "/config/countries?role=super-admin", icon: SlidersHorizontal, match: "/config/countries" },
];

function NavGroup({ title, items, pathname }: { title: string; items: Item[]; pathname: string }) {
  return (
    <div>
      <p className="px-3 pb-2 text-[11px] font-semibold text-navy-300">{title}</p>
      <ul className="space-y-0.5">
        {items.map((item) => {
          const matches = item.href
            ? item.match
              ? pathname.includes(item.match) && !(item.not && pathname.includes(item.not))
              : pathname === item.href
            : false;
          const closer = items.some((other) => {
            if (other === item || !other.href) return false;
            const otherMatch = other.match ? pathname.includes(other.match) : pathname === other.href;
            return otherMatch && (other.match ?? other.href).length > (item.match ?? item.href ?? "").length;
          });
          const active = matches && !closer;
          const base = "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors";
          const Icon = item.icon;
          return (
            <li key={item.label}>
              {item.href ? (
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    base,
                    active
                      ? "bg-navy-700 text-white shadow-[inset_3px_0_0_0_var(--color-gold-500)]"
                      : "text-navy-100 hover:bg-navy-700/70 hover:text-white",
                  )}
                >
                  <Icon className={cn("size-4", active && "text-gold-300")} />
                  {item.label}
                </Link>
              ) : (
                <span className={cn(base, "cursor-not-allowed text-navy-300/70")} title="Coming soon">
                  <Icon className="size-4" />
                  {item.label}
                  <span className="ml-auto rounded bg-navy-700 px-1.5 py-0.5 text-[10px] font-medium text-navy-200">Soon</span>
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function SidebarNav() {
  const pathname = usePathname();
  return (
    <nav className="flex flex-1 flex-col gap-7 px-3 py-6" aria-label="Primary">
      <NavGroup title="Workspace" items={WORKSPACE} pathname={pathname} />
      <NavGroup title="Analyse" items={ANALYSE} pathname={pathname} />
      <NavGroup title="Admin" items={ADMIN} pathname={pathname} />
    </nav>
  );
}
