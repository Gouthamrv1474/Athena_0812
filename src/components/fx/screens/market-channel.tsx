"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { SetupPage } from "../chrome";
import { Field, SelectInput } from "../form";
import { Callout, Chip, Icon } from "../ui";

type Group = { name: string; leaves: string[] };

const GROUPS: Group[] = [
  { name: "Product Type", leaves: ["Retail", "Hospital"] },
  { name: "Payer", leaves: ["Public", "Private or Medicare", "Medicaid"] },
  { name: "Procurement", leaves: ["Tender", "Non - Tender"] },
];
const SEGMENT_TYPES = [
  "Product Type/ Payer/ Procurement/ Sub-national or Provinces",
  "Product Type",
  "Payer",
  "Procurement",
  "Sub-national or Provinces",
] as const;

const key = (g: string, l: string) => `${g} - ${l}`;
const DEFAULT_CHECKED = ["Product Type - Retail", "Product Type - Hospital", "Payer - Public", "Payer - Private or Medicare", "Payer - Medicaid"];
// The design shows "Product Type" as indeterminate even though both children are checked.
const DEFAULT_INDET = ["Product Type"];

const checkbox = "size-4 m-0 accent-brand-600";
const row = "flex min-h-9 items-center gap-2 text-sm leading-5 text-ink-800";

function TreeCheck({ label, checked, indeterminate, onChange }: { label: string; checked: boolean; indeterminate?: boolean; onChange: (v: boolean) => void }) {
  const ref = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (ref.current) ref.current.indeterminate = !!indeterminate;
  }, [indeterminate]);
  return (
    <label className="flex cursor-pointer items-center gap-2">
      <input ref={ref} type="checkbox" className={checkbox} checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

export function MarketChannelScreen({ id }: { id: string }) {
  const [checked, setChecked] = React.useState(() => new Set(DEFAULT_CHECKED));
  const [indet, setIndet] = React.useState(() => new Set(DEFAULT_INDET));
  const [collapsed, setCollapsed] = React.useState<Set<string>>(() => new Set());
  const [query, setQuery] = React.useState("");

  const root = React.useRef<HTMLDivElement>(null);
  // Form reset (footer Clear / picker Reset) restores the design defaults for the controlled state.
  React.useEffect(() => {
    const form = root.current?.closest("form");
    const reset = () => {
      setChecked(new Set(DEFAULT_CHECKED));
      setIndet(new Set(DEFAULT_INDET));
      setCollapsed(new Set());
      setQuery("");
    };
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, []);

  const setLeaves = (g: Group, leaves: string[], on: boolean) => {
    setChecked((prev) => {
      const next = new Set(prev);
      leaves.forEach((l) => (on ? next.add(key(g.name, l)) : next.delete(key(g.name, l))));
      return next;
    });
    setIndet((prev) => {
      const next = new Set(prev);
      next.delete(g.name);
      return next;
    });
  };
  const toggleOpen = (name: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (!next.delete(name)) next.add(name);
      return next;
    });

  const q = query.trim().toLowerCase();
  const chips = GROUPS.flatMap((g) => g.leaves.map((l) => ({ g, l, k: key(g.name, l) }))).filter((c) => checked.has(c.k));

  return (
    <SetupPage
      id={id}
      slug="market-channel"
      title="Market & Channel Segmentation"
      subtitle="Select distribution channels, provincial scopes, or segment targets for forecast aggregation."
    >
      <div ref={root} className="contents">
        <div className="flex flex-col gap-1.5">
          <h2 className="mb-1.5 text-xs leading-4 font-bold tracking-[0.05em] text-[#075985] uppercase">Market Segmentation</h2>
          <Field id="f-segment-type" label="Select Type" className="gap-1.5">
            <SelectInput id="f-segment-type" name="segment-type" required options={SEGMENT_TYPES} defaultValue={SEGMENT_TYPES[0]} className="text-sm text-ink-900" />
          </Field>
          <p className="text-[11px] leading-4 text-ink-500">Choose how the market is segmented for cost benchmarking.</p>
        </div>

        <ul aria-label="Selected segments" className="flex flex-wrap gap-2">
          {chips.map(({ g, l, k }) => (
            <Chip key={k} label={`Remove ${k}`} onRemove={() => setLeaves(g, [l], false)}>
              {k}
            </Chip>
          ))}
        </ul>

        <div className="overflow-hidden rounded-fx-md border border-line-200 bg-white shadow-fx-sm">
          <div className="flex h-10 items-center gap-4 border-b border-surface-hover px-4">
            <Icon name="search" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search..."
              aria-label="Search segments"
              className="min-w-0 flex-1 bg-transparent p-0 text-sm placeholder:text-ink-500 focus:outline-none"
            />
            <button type="reset" className="text-sm font-semibold text-ink-900">Reset</button>
          </div>
          <div className="h-[15rem] overflow-y-auto px-4 py-2">
            <ul className="flex flex-col">
              {GROUPS.map((g) => {
                const leaves = g.leaves.filter((l) => !q || l.toLowerCase().includes(q) || g.name.toLowerCase().includes(q));
                if (!leaves.length) return null;
                const n = g.leaves.filter((l) => checked.has(key(g.name, l))).length;
                const open = !collapsed.has(g.name);
                return (
                  <li key={g.name}>
                    <div className={row}>
                      <button type="button" aria-expanded={open} aria-label={`Toggle ${g.name}`} onClick={() => toggleOpen(g.name)} className="inline-flex">
                        <Icon name="chevron-up" className={cn(!open && "rotate-180")} />
                      </button>
                      <TreeCheck
                        label={g.name}
                        checked={n === g.leaves.length}
                        indeterminate={indet.has(g.name) || (n > 0 && n < g.leaves.length)}
                        onChange={(v) => setLeaves(g, g.leaves, v)}
                      />
                    </div>
                    {open && (
                      <ul className="flex flex-col ps-6">
                        {leaves.map((l) => (
                          <li key={l} className={row}>
                            <span className="inline-block w-4" />
                            <TreeCheck label={l} checked={checked.has(key(g.name, l))} onChange={(v) => setLeaves(g, [l], v)} />
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
              {(!q || "sub-national or provinces".includes(q)) && (
                <li className={row}>
                  <Icon name="minus" />
                  <label className="flex cursor-pointer items-center gap-2">
                    <input type="checkbox" className={checkbox} /> Sub-national or Provinces
                  </label>
                </li>
              )}
            </ul>
          </div>
        </div>

        <Callout icon="callout-pie" title="About Market & Channel Segmentation">
          This configuration sets distribution channel splits and provincial reimbursement scopes for final uptake modeling.
        </Callout>
      </div>
    </SetupPage>
  );
}
