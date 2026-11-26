"use client";

import { YEARS } from "@/lib/forecast-data";
import { SCENARIOS } from "@/lib/governance/assumptions";
import { scenarioOption, type GovCase } from "@/lib/governance/engine";
import { cn } from "@/lib/utils";

const RAMP = [0.12, 0.3, 0.52, 0.74, 0.9, 1];

export type WaterfallItem = { label: string; value: number; kind: "total" | "delta" };

/** Start → each change → end, in USD m. Horizontal bars so long labels stay readable. */
export function Waterfall({ items, className }: { items: WaterfallItem[]; className?: string }) {
  if (items.length === 0) return null;
  const bars: (WaterfallItem & { from: number; to: number })[] = [];
  for (const it of items) {
    const prev = bars.length ? bars[bars.length - 1].to : 0;
    bars.push(it.kind === "total" ? { ...it, from: 0, to: it.value } : { ...it, from: prev, to: prev + it.value });
  }
  const lo = Math.min(...bars.map((b) => Math.min(b.from, b.to)));
  const hi = Math.max(...bars.map((b) => Math.max(b.from, b.to)));
  // Zoom to the interesting range so small deltas are visible.
  const min = Math.max(0, lo - (hi - lo) * 0.6);
  const span = Math.max(1, hi - min);
  const pct = (v: number) => ((v - min) / span) * 100;
  return (
    <ul className={cn("space-y-1.5", className)} aria-label="Net sales bridge">
      {bars.map((b, i) => {
        const left = pct(Math.min(b.from, b.to));
        const width = Math.max(1.2, Math.abs(pct(b.to) - pct(b.from)));
        return (
          <li key={i} className="grid grid-cols-[minmax(0,170px)_1fr_64px] items-center gap-2 text-xs">
            <span className="truncate text-muted-foreground" title={b.label}>{b.label}</span>
            <span className="relative h-5 rounded bg-muted/50">
              <span className={cn("absolute top-0 h-5 rounded", b.kind === "total" ? "bg-navy-500" : b.value < 0 ? "bg-red-400" : "bg-emerald-500")} style={{ left: `${left}%`, width: `${width}%` }} />
            </span>
            <span className={cn("text-right font-medium tabular-nums", b.kind === "total" ? "text-navy-900" : b.value < 0 ? "text-red-700" : "text-emerald-700")}>
              {b.kind === "total" ? `$${b.value.toFixed(1)}M` : `${b.value > 0 ? "+" : "-"}$${Math.abs(b.value).toFixed(1)}M`}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Net sales by year for the chosen scenarios (USD m). */
export function ScenarioLines({ base, picked, c }: { base: number; picked: string[]; c?: GovCase }) {
  const option = (id: string) => (c ? scenarioOption(c, id) : SCENARIOS.find((s) => s.id === id));
  const ids = picked.length ? picked : ["base", "upside", "downside"];
  const w = 420, h = 200, pad = 26;
  const max = base * 1.2;
  const x = (i: number) => pad + (i * (w - pad * 2)) / (YEARS.length - 1);
  const y = (v: number) => h - pad - (v / max) * (h - pad * 2);
  const colors = ["#084ab5", "#dba138", "#016c7d"];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Net sales by year for selected scenarios">
      {[0.25, 0.5, 0.75, 1].map((g) => <line key={g} x1={pad} x2={w - pad} y1={y(max * g)} y2={y(max * g)} stroke="#e2e8f0" />)}
      {ids.map((id, k) => {
        const m = option(id)?.multiplier ?? 1;
        const pts = RAMP.map((r, i) => `${x(i)},${y(base * m * r)}`).join(" ");
        return (
          <g key={id}>
            <polyline points={pts} fill="none" stroke={colors[k % 3]} strokeWidth="2.5" />
            <text x={w - pad - 4} y={y(base * m)} fontSize="12" fill={colors[k % 3]} dominantBaseline="middle">{option(id)?.label.split(" (")[0]}</text>
          </g>
        );
      })}
      {YEARS.map((yr, i) => <text key={yr} x={x(i)} y={h - 8} textAnchor="middle" fontSize="12" fill="#64748b">{yr}</text>)}
    </svg>
  );
}

/** Base, Downside and Upside net sales by year as a table. */
export function YearTable({ base }: { base: number }) {
  const rows = [{ label: "P90", m: 1.18 }, { label: "P50", m: 1 }, { label: "P10", m: 0.82 }];
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-xs">
        <thead className="border-b bg-muted/40"><tr><th className="px-2.5 py-2 text-left font-semibold text-muted-foreground">Net sales (USD m)</th>{YEARS.map((y) => <th key={y} className="px-2.5 py-2 text-right font-semibold text-muted-foreground">{y}</th>)}</tr></thead>
        <tbody className="divide-y">
          {rows.map((r) => (
            <tr key={r.label} className={r.label === "P50" ? "bg-navy-50/50 font-semibold" : undefined}>
              <td className="px-2.5 py-1.5">{r.label}</td>
              {RAMP.map((ramp, i) => <td key={i} className="px-2.5 py-1.5 text-right tabular-nums">{(base * r.m * ramp).toFixed(0)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
