"use client";

import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { setFieldEdit, useFieldValue } from "@/lib/edit-store";

/** Countries chosen on Scope (geography) plus bulk-up regions/countries. Active tab is shared by all workspace steps; in memory only. */
let active = "";
const listeners = new Set<() => void>();
const split = (v: string) => v.split(", ").filter(Boolean);

export function useCountries() {
  const geo = split(useFieldValue("geography", "Canada"));
  const bulk = split(useFieldValue("rest-of-region", "")).filter((b) => !geo.includes(b));
  const all = [...geo, ...bulk];
  const current = useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; },
    () => active,
    () => "",
  );
  return { geo, bulk, active: all.includes(current) ? current : all[0] ?? "" };
}

export const useActiveCountry = () => useCountries().active;

/** Each country tab has its own scenario (Base by default). */
export function useScenario(): [string, (v: string) => void] {
  const country = useActiveCountry();
  const id = `scenario-${country}`;
  const scenario = useFieldValue(id, "Base");
  return [scenario, (value) => setFieldEdit({ id, step: "market-estimation", label: `Scenario (${country})`, value, original: "Base" })];
}

export function CountryTabs() {
  const { geo, bulk, active: cur } = useCountries();
  const tab = (c: string, isBulk: boolean) => (
    <button key={c} type="button" role="tab" aria-selected={cur === c} onClick={() => { active = c; listeners.forEach((l) => l()); }}
      className={cn("rounded-fx-sm px-3 py-1.5 text-xs whitespace-nowrap text-ink-500", cur === c && "bg-white font-semibold text-ink-900 shadow-fx-xs")}>
      {c}{isBulk && <span className="ms-1.5 text-[11px] font-normal text-ink-400">Bulk up</span>}
    </button>
  );
  return (
    <div role="tablist" aria-label="Country" className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-fx-sm bg-surface-hover p-1">
      {geo.map((c) => tab(c, false))}
      {bulk.map((c) => tab(c, true))}
    </div>
  );
}
