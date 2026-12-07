"use client";

import * as React from "react";
import { SetupPage } from "../chrome";
import { getForecast } from "@/lib/forecast-data";

type CoOwner = {
  id: string;
  initials: string;
  name: string;
  role: string;
  markets: string[];
  lead?: boolean;
};

const STARTERS: CoOwner[] = [
  { id: "gv", initials: "GV", name: "Dr. Gaurav Verma", role: "Head of FC CoE", markets: ["All markets"], lead: true },
  { id: "am", initials: "AM", name: "Anjali M.", role: "Forecaster", markets: ["Germany", "Netherlands"] },
  { id: "rk", initials: "RK", name: "Rishabh K.", role: "Forecaster", markets: ["France", "Belgium"] },
  { id: "sr", initials: "SR", name: "Shekhar R.", role: "Forecaster", markets: ["Italy", "Spain"] },
  { id: "js", initials: "JS", name: "Jaskeerat S.", role: "Analyst", markets: ["United Kingdom"] },
];

function initialsFor(name: string) {
  const letters = name.split(" ").filter(Boolean).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  return letters || "NC";
}

function Star() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 fill-gold-500">
      <path d="M8 1.4l1.7 3.7 4 .5-3 2.8.8 4L8 10.6 4.5 12.4l.8-4-3-2.8 4-.5L8 1.4z" />
    </svg>
  );
}

export function AssignCoOwnersScreen({ id }: { id: string }) {
  const product = getForecast(id)?.product ?? "SDZ-Semaglutide";
  const [rows, setRows] = React.useState(STARTERS);
  const [due, setDue] = React.useState("2026-12-18");
  const [addingMarketFor, setAddingMarketFor] = React.useState<string | null>(null);
  const [draftMarket, setDraftMarket] = React.useState("");
  const dateRef = React.useRef<HTMLInputElement>(null);
  const dueLabel = new Date(`${due}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const namedMarkets = new Set(rows.flatMap((row) => row.markets.filter((market) => market && market !== "All markets")));
  const marketCount = namedMarkets.size || 7;

  const update = (rowId: string, patch: Partial<CoOwner>) => {
    setRows((current) => current.map((row) => (row.id === rowId ? { ...row, ...patch, initials: patch.name ? initialsFor(patch.name) : row.initials } : row)));
  };

  const addMarket = (rowId: string) => {
    const value = draftMarket.trim();
    if (!value) {
      setAddingMarketFor(null);
      return;
    }
    setRows((current) => current.map((row) => (row.id === rowId && !row.markets.includes(value) ? { ...row, markets: [...row.markets, value] } : row)));
    setDraftMarket("");
    setAddingMarketFor(null);
  };

  return (
    <SetupPage
      id={id}
      slug="assign-co-owners"
      stepper="top"
      title="Assign Co-owners & Send"
      subtitle="Pick the CoE team, map them to markets and send. Each Co-owner gets a notification and a task on their landing page."
    >
      <section className="relative rounded-2xl border border-dashed border-gold-400 px-4 pt-7 pb-5 sm:px-5">
        <span className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold-100 px-3 py-1 text-[10px] font-bold tracking-[0.08em] text-gold-800 uppercase">
          New · Assign co-owners
        </span>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_18.5rem]">
          <div className="min-w-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] text-sm">
                <thead>
                  <tr className="border-b border-navy-100 text-left text-xs font-medium text-muted-foreground">
                    <th className="px-2 py-3 font-medium">Co-owner</th>
                    <th className="px-2 py-3 font-medium">Role</th>
                    <th className="px-2 py-3 font-medium">Markets assigned</th>
                    <th className="px-2 py-3 text-right font-medium"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-b border-navy-50 last:border-0">
                      <td className="px-2 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy-800 text-xs font-semibold text-gold-300">{row.initials}</span>
                          <input aria-label={`${row.name} name`} value={row.name} onChange={(event) => update(row.id, { name: event.target.value })} className="w-full min-w-36 bg-transparent font-semibold text-navy-900 outline-none" />
                        </div>
                      </td>
                      <td className="px-2 py-3.5">
                        <input aria-label={`${row.name} role`} value={row.role} onChange={(event) => update(row.id, { role: event.target.value })} className="w-full min-w-28 bg-transparent text-navy-800 outline-none" />
                      </td>
                      <td className="px-2 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {row.markets.map((market) => (
                            <span key={market} className="inline-flex items-center gap-1 rounded-full bg-navy-50 px-2.5 py-1 text-xs font-medium text-navy-700">
                              {market}
                              <button
                                type="button"
                                aria-label={`Remove ${market} from ${row.name}`}
                                onClick={() => update(row.id, { markets: row.markets.filter((item) => item !== market) })}
                                className="text-navy-400 hover:text-navy-800"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                          {addingMarketFor === row.id ? (
                            <span className="inline-flex h-7 items-center gap-1 rounded-full border border-dashed border-gold-500 bg-gold-50 pl-2.5 pr-1">
                              <input
                                autoFocus
                                aria-label={`Add a market for ${row.name}`}
                                value={draftMarket}
                                placeholder="Country name"
                                onChange={(event) => setDraftMarket(event.target.value)}
                                onKeyDown={(event) => {
                                  if (event.key === "Enter") {
                                    event.preventDefault();
                                    addMarket(row.id);
                                  }
                                  if (event.key === "Escape") setAddingMarketFor(null);
                                }}
                                onBlur={() => addMarket(row.id)}
                                className="w-24 bg-transparent text-xs text-navy-900 outline-none placeholder:text-navy-400"
                              />
                              <button
                                type="button"
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => addMarket(row.id)}
                                className="rounded-full bg-navy-800 px-2 py-0.5 text-[11px] font-semibold text-white"
                              >
                                Add
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => { setAddingMarketFor(row.id); setDraftMarket(""); }}
                              className="inline-flex h-7 items-center gap-1 rounded-full border border-dashed border-navy-300 bg-white px-2.5 text-xs font-semibold text-navy-600 hover:border-gold-500 hover:bg-gold-50 hover:text-navy-900"
                            >
                              <span aria-hidden="true" className="text-sm leading-none">+</span>
                              Market
                            </button>
                          )}
                          {row.lead ? (
                            <span className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-navy-800">
                              <Star /> Lead
                            </span>
                          ) : (
                            <button type="button" onClick={() => setRows((current) => current.map((item) => ({ ...item, lead: item.id === row.id })))} className="ml-auto text-[11px] font-semibold text-navy-400 hover:text-gold-700">
                              Make lead
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-2 py-3.5 text-right">
                        <button type="button" onClick={() => setRows((current) => current.filter((item) => item.id !== row.id))} className="text-xs font-medium text-navy-500 hover:underline" disabled={rows.length === 1}>
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button
              type="button"
              onClick={() => setRows((current) => [...current, { id: `new-${current.length + 1}`, initials: "NC", name: "New co-owner", role: "Forecaster", markets: [] }])}
              className="mt-4 text-sm font-semibold text-brand-600 hover:underline"
            >
              + Add Co-owner
            </button>
          </div>
          <aside className="border-t border-gold-200 pt-5 xl:border-t-0 xl:border-l xl:pt-1 xl:pl-6">
            <h2 className="text-sm font-bold text-navy-900">Guidance for Co-owners</h2>
            <p className="mt-2 text-xs leading-5 text-navy-700">Use the liraglutide analogue curve. Keep GTN at regional policy unless local tender data says otherwise. Flag any market where launch moves more than 15 days.</p>
            <div className="mt-5">
              <p className="text-xs font-semibold text-navy-900">Due date <span className="text-req">*</span></p>
              <button
                type="button"
                onClick={() => dateRef.current?.showPicker?.()}
                className="mt-1.5 flex h-10 w-full items-center rounded-lg border border-line-200 bg-white px-3 text-left text-sm text-navy-900"
              >
                {dueLabel}
              </button>
              <input ref={dateRef} type="date" required value={due} onChange={(event) => setDue(event.target.value)} className="sr-only" tabIndex={-1} />
            </div>
            <div className="mt-5 rounded-xl border border-gold-200 bg-gold-50/70 p-3.5">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-gold-700 uppercase">Notification preview</p>
              <p className="mt-2 text-sm leading-5 text-navy-800">
                Nalina Sen assigned you <span className="font-semibold text-navy-900">{product}</span>: build the forecast for {marketCount} markets by {dueLabel}.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </SetupPage>
  );
}
