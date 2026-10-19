"use client";

import { useState } from "react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { Plus, X } from "lucide-react";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Section, inputClass } from "./section";
import { COGS_MARGIN, GTN_COMPONENTS, PRICE_TREND } from "@/lib/forecast-data";
import { cn } from "@/lib/utils";

const config = {
  gross: { label: "Gross price", color: "var(--color-navy-300)" },
  net: { label: "Net price", color: "var(--color-gold-500)" },
} satisfies ChartConfig;

type Extra = { id: number; name: string; pct: number };

const usd = (n: number) => `$${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

export function PricingStep() {
  const [list, setList] = useState(GTN_COMPONENTS[0].value);
  const [discount, setDiscount] = useState(GTN_COMPONENTS[1].value);
  const [rebates, setRebates] = useState(GTN_COMPONENTS[2].value);
  const [cogs, setCogs] = useState(COGS_MARGIN[0].value);
  const [extras, setExtras] = useState<Extra[]>([]);

  const gross = list * (1 - discount / 100);
  const afterRebates = gross * (1 - rebates / 100);
  const net = extras.reduce((p, e) => p * (1 - e.pct / 100), afterRebates);
  const margin = net - cogs;
  const marginPct = net > 0 ? (margin / net) * 100 : 0;

  const bars = [
    { label: "Originator list price", value: list, tone: "bg-navy-300", delta: null as string | null },
    { label: "Biosimilar price", value: gross, tone: "bg-navy-500", delta: `−${usd(list - gross)}` },
    { label: "Net price after GTN", value: net, tone: "bg-gold-500", delta: `−${usd(gross - net)}` },
    { label: "COGS", value: cogs, tone: "bg-navy-200", delta: null },
  ];

  const numInput = (value: number, set: (n: number) => void, label: string, suffix: string) => (
    <div className="relative w-36">
      <input
        aria-label={label}
        type="number"
        value={value}
        onChange={(e) => set(Number(e.target.value))}
        className={cn(inputClass, "tabular pr-14 text-right")}
      />
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{suffix}</span>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-5">
        <Section
          className="lg:col-span-3"
          title="Gross-to-net inputs"
          description="Three core inputs, plus any further components your market needs."
          action={
            <button
              onClick={() => setExtras((c) => [...c, { id: Date.now(), name: "Additional component", pct: 0 }])}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium text-navy-600 hover:bg-navy-50"
            >
              <Plus className="size-4" /> Add component
            </button>
          }
        >
          <ul className="divide-y">
            {[
              { n: 1, name: "Originator price", hint: "Per unit, list", el: numInput(list, setList, "Originator price", "USD") },
              { n: 2, name: "Biosimilar discount vs. originator", hint: "Applied to list price", el: numInput(discount, setDiscount, "Discount", "%") },
              { n: 3, name: "SDZ rebates", hint: "Applied after discount", el: numInput(rebates, setRebates, "Rebates", "%") },
            ].map((r) => (
              <li key={r.n} className="flex items-center justify-between gap-4 py-3 first:pt-0">
                <div className="flex items-center gap-3">
                  <span className="tabular flex size-6 items-center justify-center rounded-full bg-navy-50 text-xs font-semibold text-navy-500">{r.n}</span>
                  <div>
                    <p className="text-sm font-medium text-navy-800">{r.name}</p>
                    <p className="text-xs text-muted-foreground">{r.hint}</p>
                  </div>
                </div>
                {r.el}
              </li>
            ))}
            {extras.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 py-3">
                <input
                  aria-label="Component name"
                  value={e.name}
                  onChange={(ev) => setExtras((c) => c.map((x) => (x.id === e.id ? { ...x, name: ev.target.value } : x)))}
                  className={cn(inputClass, "max-w-xs")}
                />
                <div className="flex items-center gap-2">
                  {numInput(e.pct, (n) => setExtras((c) => c.map((x) => (x.id === e.id ? { ...x, pct: n } : x))), `${e.name} percent`, "%")}
                  <button
                    aria-label={`Remove ${e.name}`}
                    onClick={() => setExtras((c) => c.filter((x) => x.id !== e.id))}
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-muted"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <div className="border-t pt-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">COGS and margin</p>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-navy-800">COGS per unit</p>
                <p className="text-xs text-muted-foreground">Margin is derived from net price</p>
              </div>
              {numInput(cogs, setCogs, "COGS", "USD")}
            </div>
          </div>
        </Section>

        <Section className="lg:col-span-2" title="Price waterfall" description="Per unit, at launch">
          <ul className="space-y-3">
            {bars.map((b) => (
              <li key={b.label}>
                <div className="mb-1 flex items-baseline justify-between text-sm">
                  <span className="text-navy-800">{b.label}</span>
                  <span className="tabular font-semibold text-navy-800">{usd(b.value)}</span>
                </div>
                <div className="h-2.5 rounded-full bg-navy-50">
                  <div className={cn("h-full rounded-full", b.tone)} style={{ width: `${Math.min((b.value / list) * 100, 100)}%` }} />
                </div>
                {b.delta && <p className="mt-0.5 text-right text-xs text-gold-700">{b.delta}</p>}
              </li>
            ))}
          </ul>
          <div className="grid grid-cols-2 gap-3 border-t pt-4">
            <div>
              <p className="text-xs text-muted-foreground">Gross margin / unit</p>
              <p className="tabular text-xl font-semibold text-navy-800">{usd(margin)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Margin %</p>
              <p className="tabular text-xl font-semibold text-navy-800">{marginPct.toFixed(1)}%</p>
            </div>
          </div>
        </Section>
      </div>

      <Section title="Price trend" description="Gross versus net price per unit, 2027–2031 (base case)">
        <ChartContainer config={config} className="h-[240px] w-full">
          <LineChart data={PRICE_TREND} margin={{ left: 0, right: 8, top: 8 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="year" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis tickLine={false} axisLine={false} width={48} domain={[500, 900]} tickFormatter={(v) => `$${v}`} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            <Line dataKey="gross" stroke="var(--color-gross)" strokeWidth={2.5} dot={{ r: 3 }} />
            <Line dataKey="net" stroke="var(--color-net)" strokeWidth={2.5} dot={{ r: 3 }} />
          </LineChart>
        </ChartContainer>
      </Section>
    </div>
  );
}
