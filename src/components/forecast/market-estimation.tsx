"use client";

import { useState } from "react";
import { Line, LineChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { AlertCircle, CheckCircle2, Plus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Section, inputClass } from "./section";
import { DEFAULT_CHANNELS, EPI_FUNNEL, MARKET_EVENTS, MARKET_VOLUME } from "@/lib/forecast-data";
import { cn } from "@/lib/utils";

const config = {
  historical: { label: "Historical", color: "var(--color-navy-500)" },
  baseline: { label: "Baseline market", color: "var(--color-navy-300)" },
  adjusted: { label: "Event-adjusted market", color: "var(--color-gold-500)" },
} satisfies ChartConfig;

const APPROACHES = [
  { id: "epi", label: "Epidemiology-based", note: "Patient funnel to treated volume" },
  { id: "trend", label: "Historical trend", note: "Extrapolate observed volume" },
];

export function MarketEstimation() {
  const [approach, setApproach] = useState("epi");
  const [channels, setChannels] = useState(DEFAULT_CHANNELS);
  const total = channels.reduce((s, c) => s + (Number.isFinite(c.share) ? c.share : 0), 0);
  const valid = total === 100;

  const update = (id: string, patch: Partial<(typeof channels)[number]>) =>
    setChannels((cur) => cur.map((c) => (c.id === id ? { ...c, ...patch } : c)));

  return (
    <div className="space-y-6">
      <ol className="grid gap-3 sm:grid-cols-3">
        {[
          ["1", "Estimate baseline market", "Epidemiology and historical volume"],
          ["2", "Apply market events", "Produces the event-adjusted market"],
          ["3", "Split by channel", "Allocate adjusted volume to channels"],
        ].map(([n, t, d]) => (
          <li key={n} className="flex items-start gap-3 rounded-xl border bg-card px-4 py-3">
            <span className="tabular flex size-6 shrink-0 items-center justify-center rounded-full bg-navy-50 text-xs font-semibold text-navy-500">{n}</span>
            <div>
              <p className="text-sm font-medium text-navy-800">{t}</p>
              <p className="text-xs text-muted-foreground">{d}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="grid gap-6 lg:grid-cols-5">
        <Section
          className="lg:col-span-2"
          title="Baseline market"
          description="Choose how the starting market size is estimated."
        >
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Estimation approach">
            {APPROACHES.map((a) => (
              <button
                key={a.id}
                role="radio"
                aria-checked={approach === a.id}
                onClick={() => setApproach(a.id)}
                className={cn(
                  "rounded-lg border px-3 py-2.5 text-left transition-colors",
                  approach === a.id ? "border-gold-500 bg-gold-50" : "hover:bg-navy-50",
                )}
              >
                <span className="block text-sm font-medium text-navy-800">{a.label}</span>
                <span className="text-xs text-muted-foreground">{a.note}</span>
              </button>
            ))}
          </div>

          {approach === "epi" ? (
            <ul className="space-y-1.5">
              {EPI_FUNNEL.map((row, i) => (
                <li key={row.label} className="relative overflow-hidden rounded-lg border px-3.5 py-2.5">
                  <span
                    aria-hidden
                    className="absolute inset-y-0 left-0 bg-navy-50"
                    style={{ width: `${100 - i * 17}%` }}
                  />
                  <div className="relative flex items-baseline justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-navy-800">{row.label}</p>
                      <p className="text-xs text-muted-foreground">{row.note}</p>
                    </div>
                    <p className="tabular text-sm font-semibold text-navy-800">
                      {row.value}
                      {row.unit}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-lg bg-navy-50 px-3.5 py-3 text-sm text-navy-600">
              Uses 3 years of historical volume (2023–2025) and trends it forward. Switch to epidemiology for launch-stage assets with little history.
            </p>
          )}
        </Section>

        <Section
          className="lg:col-span-3"
          title="Market volume"
          description="Thousand standard units, EU5 + Belgium. Baseline versus event-adjusted."
        >
          <ChartContainer config={config} className="h-[280px] w-full">
            <LineChart data={MARKET_VOLUME} margin={{ left: 0, right: 8, top: 8 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="year" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis tickLine={false} axisLine={false} width={44} domain={[3500, 6500]} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Line dataKey="historical" stroke="var(--color-historical)" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
              <Line dataKey="baseline" stroke="var(--color-baseline)" strokeWidth={2} strokeDasharray="5 4" dot={false} connectNulls />
              <Line dataKey="adjusted" stroke="var(--color-adjusted)" strokeWidth={2.5} dot={false} connectNulls />
            </LineChart>
          </ChartContainer>
        </Section>
      </div>

      <Section
        title="Market events"
        description="Events adjust the baseline to give the event-adjusted market."
        action={
          <button className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium text-navy-600 hover:bg-navy-50">
            <Plus className="size-4" /> Add event
          </button>
        }
      >
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Event</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Year</TableHead>
              <TableHead className="text-right">Volume impact</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {MARKET_EVENTS.map((e) => (
              <TableRow key={e.name}>
                <TableCell className="font-medium text-navy-800">{e.name}</TableCell>
                <TableCell>
                  <Badge variant="outline" className="border-navy-100 text-navy-600">{e.type}</Badge>
                </TableCell>
                <TableCell className="tabular">{e.year}</TableCell>
                <TableCell
                  className={cn("tabular text-right font-medium", e.impact.startsWith("−") ? "text-gold-700" : "text-navy-500")}
                >
                  {e.impact}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>

      <Section
        title="Channel split"
        description="Divide the event-adjusted market across channels. Add as many channels as you need; shares must total 100%."
        action={
          <button
            onClick={() =>
              setChannels((cur) => [...cur, { id: `ch-${cur.length + 1}-${Date.now()}`, name: "New channel", share: 0 }])
            }
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium text-navy-600 hover:bg-navy-50"
          >
            <Plus className="size-4" /> Add channel
          </button>
        }
      >
        <div className="flex h-3 overflow-hidden rounded-full bg-navy-50" role="img" aria-label="Channel split">
          {channels.map((c, i) => (
            <span
              key={c.id}
              style={{ width: `${Math.max(c.share, 0)}%` }}
              className={["bg-navy-500", "bg-gold-500", "bg-navy-300", "bg-gold-300", "bg-navy-200"][i % 5]}
            />
          ))}
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {channels.map((c) => (
            <li key={c.id} className="flex items-center gap-2">
              <input
                aria-label="Channel name"
                value={c.name}
                onChange={(e) => update(c.id, { name: e.target.value })}
                className={cn(inputClass, "flex-1")}
              />
              <div className="relative w-24">
                <input
                  aria-label={`${c.name} share`}
                  type="number"
                  min={0}
                  max={100}
                  value={c.share}
                  onChange={(e) => update(c.id, { share: Number(e.target.value) })}
                  className={cn(inputClass, "tabular pr-7 text-right")}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">%</span>
              </div>
              <button
                aria-label={`Remove ${c.name}`}
                onClick={() => setChannels((cur) => cur.filter((x) => x.id !== c.id))}
                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-navy-600"
              >
                <X className="size-4" />
              </button>
            </li>
          ))}
        </ul>
        <p
          className={cn(
            "flex items-center gap-2 text-sm font-medium",
            valid ? "text-navy-500" : "text-gold-700",
          )}
          role="status"
        >
          {valid ? <CheckCircle2 className="size-4" /> : <AlertCircle className="size-4" />}
          <span className="tabular">Total {total}%</span>
          <span className="font-normal text-muted-foreground">
            {valid ? "· Ready to continue" : `· ${total > 100 ? "Over" : "Under"} by ${Math.abs(100 - total)} pts`}
          </span>
        </p>
      </Section>
    </div>
  );
}
