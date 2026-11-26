"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, HelpCircle, LayoutList, ShieldCheck, Sparkles, Workflow } from "lucide-react";
import { cn } from "@/lib/utils";
import { useGovernance } from "./governance-store";
import { ACTIVE_ACTORS, ACTOR_LABELS, ACTOR_NAMES } from "@/lib/governance/engine";
import type { ActorId } from "@/lib/governance/flow";
import { OPEN_QUERIES } from "@/lib/governance/open-queries";

const TABS: { href: string; label: string; icon: typeof Sparkles; exact?: boolean; badge?: string; highlight?: boolean }[] = [
  { href: "/governance/walkthrough", label: "Guided walkthrough", icon: Sparkles, highlight: true },
  { href: "/governance", label: "Forecast cases", icon: LayoutList, exact: true },
  { href: "/governance/flow", label: "Flow chart", icon: Workflow },
  { href: "/governance/matrix", label: "Who can act", icon: ShieldCheck },
  { href: "/governance/case-log", label: "Case log", icon: ClipboardList },
  { href: "/governance/open-queries", label: "Open queries", icon: HelpCircle, badge: `${OPEN_QUERIES.filter((q) => q.status === "Open").length} open` },
];

export function GovernanceNav() {
  const pathname = usePathname();
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 border-b">
      <nav aria-label="Governance sections" className="flex flex-wrap gap-1">
        {TABS.map((t) => {
          const active = t.exact ? pathname === t.href : pathname.startsWith(t.href);
          const Icon = t.icon;
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
                active ? "border-gold-500 text-navy-900" : "border-transparent text-muted-foreground hover:text-navy-700",
                t.highlight && !active && "text-gold-800",
              )}
            >
              <Icon className={cn("size-4", t.highlight && "text-gold-600")} />
              {t.label}
              {t.badge && <span className="rounded-full bg-yellow-200 px-1.5 text-[10px] font-semibold text-yellow-900">{t.badge}</span>}
            </Link>
          );
        })}
      </nav>
      <ActorSwitch />
    </div>
  );
}

export function ActorSwitch({ className }: { className?: string }) {
  const { actor, setActor } = useGovernance();
  return (
    <label className={cn("mb-1.5 flex min-w-0 max-w-full items-center gap-2 text-xs text-muted-foreground", className)}>
      <span className="font-semibold">Acting as</span>
      <select
        value={actor}
        onChange={(e) => setActor(e.target.value as ActorId)}
        className="h-8 min-w-0 flex-1 rounded-lg border bg-card px-2 text-xs font-medium text-navy-900 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
      >
        {ACTIVE_ACTORS.map((a) => (
          <option key={a} value={a}>
            {ACTOR_LABELS[a]} — {ACTOR_NAMES[a]}
          </option>
        ))}
      </select>
    </label>
  );
}
