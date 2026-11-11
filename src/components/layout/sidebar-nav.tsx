"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardCheck,
  FileStack,
  LayoutDashboard,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Item = { label: string; href?: string; icon: LucideIcon; match?: string };

const WORKSPACE: Item[] = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Forecasts", href: "/forecast/sdz-ustekinumab/configuration", icon: FileStack, match: "/forecast" },
  { label: "Review", href: "/review", icon: ClipboardCheck, match: "/review" },
  { label: "Personas", href: "/persona", icon: Users, match: "/persona" },
];

function NavGroup({ title, items, pathname }: { title: string; items: Item[]; pathname: string }) {
  return (
    <div>
      <p className="px-3 pb-2 text-xs font-bold text-[#b6c2ce]">{title}</p>
      <ul className="space-y-0.5">
        {items.map((item) => {
          const active = item.href
            ? item.match
              ? pathname.startsWith(item.match)
              : pathname === item.href
            : false;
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
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "text-sidebar-foreground hover:bg-white/10 hover:text-white",
                  )}
                >
                  <Icon className="size-4" />
                  {item.label}
                </Link>
              ) : (
                <span className={cn(base, "cursor-not-allowed text-[#a6b4c1]")} title="Coming soon">
                  <Icon className="size-4" />
                  {item.label}
                  <span className="ml-auto rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-[#c5cfd9]">Soon</span>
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
    </nav>
  );
}
