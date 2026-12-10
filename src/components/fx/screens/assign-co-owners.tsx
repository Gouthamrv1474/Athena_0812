"use client";

import * as React from "react";
import { SetupPage } from "../chrome";
import { getForecast } from "@/lib/forecast-data";
import { fmtDate } from "@/lib/display";

type Market = { name: string; due: string };

type CoOwner = {
  id: string;
  initials: string;
  name: string;
  role: string;
  markets: Market[];
};

const DEFAULT_DUE = "2026-12-18";
const m = (name: string): Market => ({ name, due: DEFAULT_DUE });

const STARTERS: CoOwner[] = [
  { id: "gv", initials: "GV", name: "Dr. Gaurav Verma", role: "Head of FC CoE", markets: [m("All markets")] },
  { id: "am", initials: "AM", name: "Anjali M.", role: "Forecaster", markets: [m("Germany"), m("Netherlands")] },
  { id: "rk", initials: "RK", name: "Rishabh S.", role: "Forecaster", markets: [m("France"), m("Belgium")] },
  { id: "sr", initials: "SR", name: "Sekhar R.", role: "Forecaster", markets: [m("Italy"), m("Spain")] },
  { id: "js", initials: "JS", name: "Jaskeerat S.", role: "Analyst", markets: [m("United Kingdom")] },
];

function initialsFor(name: string) {
  const letters = name.split(" ").filter(Boolean).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  return letters || "NC";
}

export function AssignCoOwnersScreen({ id }: { id: string }) {
  const product = getForecast(id)?.product ?? "SDZ-Semaglutide";
  const [rows, setRows] = React.useState(STARTERS);
  const [addingMarketFor, setAddingMarketFor] = React.useState<string | null>(null);
  const [draftMarket, setDraftMarket] = React.useState("");
  const [draftDue, setDraftDue] = React.useState(DEFAULT_DUE);
  const dueLabel = fmtDate(rows.flatMap((row) => row.markets.map((market) => market.due)).sort()[0] ?? DEFAULT_DUE);
  const namedMarkets = new Set(rows.flatMap((row) => row.markets.map((market) => market.name).filter((name) => name && name !== "All markets")));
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
    setRows((current) => current.map((row) => (row.id === rowId && !row.markets.some((market) => market.name === value) ? { ...row, markets: [...row.markets, { name: value, due: draftDue }] } : row)));
    setDraftMarket("");
    setAddingMarketFor(null);
  };

  const setMarketDue = (rowId: string, name: string, value: string) => {
    setRows((current) => current.map((row) => (row.id === rowId ? { ...row, markets: row.markets.map((market) => (market.name === name ? { ...market, due: value } : market)) } : row)));
  };

  return (
    <SetupPage
      id={id}
      slug="assign-co-owners"
      stepper="top"
      title="Assign Co-owners & Notify"
      subtitle="Pick the CoE team, map them to markets and send. Each Co-owner gets a notification and a task on their landing page."
    >
      <section>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_18.5rem]">
          <div className="min-w-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[46rem] text-sm">
                <thead>
                  <tr className="border-b border-navy-100 text-left text-xs font-medium text-muted-foreground">
                    <th className="px-2 py-3 font-medium">Co-owner</th>
                    <th className="px-2 py-3 font-medium">Role</th>
                    <th className="px-2 py-3 font-medium">Markets assigned</th>
                    <th className="px-2 py-3 font-medium">Due date</th>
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
                        <div className="flex flex-col items-start gap-1.5">
                          {row.markets.map((market) => (
                            <span key={market.name} className="inline-flex h-7 items-center gap-1 rounded-full bg-navy-50 px-2.5 text-xs font-medium text-navy-700">
                              {market.name}
                              <button
                                type="button"
                                aria-label={`Delete ${market.name} from ${row.name}`}
                                onClick={() => update(row.id, { markets: row.markets.filter((item) => item.name !== market.name) })}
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
                              <input
                                type="date"
                                aria-label="Due date for the new market"
                                value={draftDue}
                                onChange={(event) => setDraftDue(event.target.value)}
                                onBlur={() => addMarket(row.id)}
                                className="w-28 bg-transparent text-xs text-navy-900 outline-none"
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
                              onClick={() => { setAddingMarketFor(row.id); setDraftMarket(""); setDraftDue(DEFAULT_DUE); }}
                              className="inline-flex h-7 items-center gap-1 rounded-full border border-dashed border-navy-300 bg-white px-2.5 text-xs font-semibold text-navy-600 hover:border-gold-500 hover:bg-gold-50 hover:text-navy-900"
                            >
                              <span aria-hidden="true" className="text-sm leading-none">+</span>
                              Market
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-2 py-3.5">
                        <div className="flex flex-col items-start gap-1.5">
                          {row.markets.map((market) => (
                            <input
                              key={market.name}
                              type="date"
                              aria-label={`Due date for ${market.name}`}
                              value={market.due}
                              onChange={(event) => setMarketDue(row.id, market.name, event.target.value)}
                              className="h-7 bg-transparent text-xs text-navy-800 outline-none"
                            />
                          ))}
                        </div>
                      </td>
                      <td className="px-2 py-3.5 text-right">
                        <button type="button" onClick={() => setRows((current) => current.filter((item) => item.id !== row.id))} className="text-xs font-medium text-navy-500 hover:underline" disabled={rows.length === 1}>
                          Delete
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
            <div className="mt-5 rounded-xl border border-gold-200 bg-gold-50/70 p-3.5">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-gold-700 uppercase">Notification preview</p>
              <p className="mt-2 text-sm leading-5 text-navy-800">
                Nalina Sen assigned you <span className="font-semibold text-navy-900">{product}</span>: build the forecast for {marketCount} markets, first due {dueLabel}.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </SetupPage>
  );
}
