"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { isCoE, toSetupRole } from "@/lib/forecast-rules";
import { SEGMENT_TYPES, SEED, type CountryConfig, type SegmentType } from "@/lib/country-config";
import { setCountryConfigs, useCountryConfigs } from "../fx/country-config-store";


/** CoE-only: which market segments each country starts with, and which are optional. Other roles see it read-only. */
export function CountryConfigPage() {
  const role = toSetupRole(useSearchParams().get("role"));
  const edit = isCoE(role);
  const all = useCountryConfigs();
  const [name, setName] = React.useState("");
  const countries = Object.keys(all);
  const patch = (c: string, next: CountryConfig) => setCountryConfigs({ ...all, [c]: next });
  const cycle = (c: string, t: SegmentType) => {
    const cfg = all[c];
    // none -> default -> optional -> none
    const inDef = cfg.defaults.includes(t), inOpt = cfg.optional.includes(t);
    const without = (a: SegmentType[]) => a.filter((x) => x !== t);
    patch(c, inDef ? { defaults: without(cfg.defaults), optional: [...cfg.optional, t] } : inOpt ? { defaults: cfg.defaults, optional: without(cfg.optional) } : { defaults: [...cfg.defaults, t], optional: cfg.optional });
  };
  const add = () => {
    const n = name.trim();
    if (!n || all[n]) return;
    setCountryConfigs({ ...all, [n]: { defaults: ["Product Type"], optional: ["Procurement", "Molecule"] } });
    setName("");
  };
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold text-ink-900">Country configuration</h1>
        <p className="mt-1 text-sm text-ink-600">Default market segments per country. Forecasts load these automatically; owners can only select or deselect within them.</p>
      </div>
      {!edit && <p role="status" className="rounded-fx-md border border-brand-border bg-brand-50 px-4 py-2.5 text-xs text-ink-700">Only the CoE can change country defaults. Viewing read-only.</p>}
      <div className="overflow-x-auto rounded-fx-lg border border-line-200 bg-white">
        <table className="w-full border-collapse text-xs text-ink-800">
          <caption className="sr-only">Default segment types per country</caption>
          <thead>
            <tr>
              <th scope="col" className="bg-surface-sunken p-3 text-start font-semibold">Country</th>
              {SEGMENT_TYPES.map((t) => <th key={t} scope="col" className="bg-surface-sunken p-3 text-start font-semibold">{t}</th>)}
            </tr>
          </thead>
          <tbody>
            {countries.map((c) => (
              <tr key={c} className="border-t border-line-200">
                <th scope="row" className="p-3 text-start font-medium">{c}</th>
                {SEGMENT_TYPES.map((t) => {
                  const state = all[c].defaults.includes(t) ? "Default" : all[c].optional.includes(t) ? "Optional" : "Off";
                  return (
                    <td key={t} className="p-3">
                      <button type="button" disabled={!edit} onClick={() => cycle(c, t)} aria-label={`${c} ${t}: ${state}`} className="rounded-fx-sm border border-line-200 px-2 py-1 disabled:opacity-60 data-[s=Default]:border-brand-600 data-[s=Default]:bg-brand-50 data-[s=Default]:font-bold" data-s={state}>
                        {state}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-ink-500">Click a cell to cycle Off → Default → Optional. Countries not listed use Retail / Hospital.</p>
      {edit && (
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="f-new-country" className="text-xs font-semibold text-ink-800">Add country</label>
          <input id="f-new-country" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} className="h-8 rounded-fx-sm border border-line-200 px-2 text-xs" />
          <button type="button" onClick={add} className="h-8 rounded-fx-sm bg-brand-600 px-3 text-xs font-semibold text-white">Add</button>
          <button type="button" onClick={() => setCountryConfigs(SEED)} className="h-8 rounded-fx-sm border border-line-200 px-3 text-xs">Reset to seed</button>
        </div>
      )}
    </div>
  );
}
