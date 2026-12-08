"use client";

import { ForecastRequestTable } from "./forecast-request-table";
import type { InboxItem, LandingActionId, LandingPersonaConfig } from "@/lib/landing-config";

export function WaitingOnMeInbox({
  config,
  items,
  onAction,
}: {
  config: LandingPersonaConfig;
  items: InboxItem[];
  onAction: (item: InboxItem, action: LandingActionId) => void;
}) {
  return (
    <section className="relative rounded-2xl border border-dashed border-gold-400 bg-card px-4 py-5 shadow-xs sm:px-5">
      <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold-100 px-3 py-1 text-[10px] font-bold tracking-wide text-gold-800 uppercase">
        {config.inboxBadge}
      </span>
      <div className="flex flex-wrap items-start justify-between gap-3 pr-1">
        <div>
          <h2 className="text-lg font-semibold text-navy-800">{config.inboxTitle}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{config.inboxDescription}</p>
        </div>
        <p className="text-sm font-medium text-gold-700">{items.length} {items.length === 1 ? "item" : "items"}</p>
      </div>
      <div className="mt-4">
        <ForecastRequestTable persona={config.id} columns={config.columns} items={items} onAction={onAction} />
      </div>
    </section>
  );
}
