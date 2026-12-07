"use client";

import { STATUS_LABEL, uniqueOptions, type InboxItem, type LandingFilterId } from "@/lib/landing-config";

export type LandingFilterState = {
  product: string;
  status: string;
  market: string;
  cycle: string;
};

export const EMPTY_FILTERS: LandingFilterState = {
  product: "all",
  status: "all",
  market: "all",
  cycle: "all",
};

function optionsFor(items: InboxItem[], id: LandingFilterId) {
  if (id === "product") return uniqueOptions(items, "product");
  if (id === "market") return uniqueOptions(items, "market");
  if (id === "cycle") return uniqueOptions(items, "cycle");
  return uniqueOptions(items, "status").map((status) => STATUS_LABEL[status as keyof typeof STATUS_LABEL] ? status : status);
}

export function ForecastFilters({
  filters,
  items,
  value,
  onChange,
}: {
  filters: { id: LandingFilterId; label: string }[];
  items: InboxItem[];
  value: LandingFilterState;
  onChange: (next: LandingFilterState) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {filters.map((filter) => {
        const choices = optionsFor(items, filter.id);
        return (
          <label key={filter.id} className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            {filter.label}
            <select
              value={value[filter.id]}
              onChange={(event) => onChange({ ...value, [filter.id]: event.target.value })}
              className="h-9 min-w-32 rounded-lg border bg-card px-2.5 text-sm text-navy-800 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              <option value="all">All</option>
              {choices.map((choice) => (
                <option key={choice} value={choice}>
                  {filter.id === "status" ? STATUS_LABEL[choice as keyof typeof STATUS_LABEL] ?? choice : choice}
                </option>
              ))}
            </select>
          </label>
        );
      })}
    </div>
  );
}

export function matchesFilters(item: InboxItem, filters: LandingFilterState) {
  if (filters.product !== "all" && item.product !== filters.product) return false;
  if (filters.market !== "all" && item.market !== filters.market) return false;
  if (filters.cycle !== "all" && item.cycle !== filters.cycle) return false;
  if (filters.status !== "all" && item.status !== filters.status) return false;
  return true;
}
