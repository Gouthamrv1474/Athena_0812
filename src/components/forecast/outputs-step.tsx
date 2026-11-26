"use client";

import { useState } from "react";
import Link from "next/link";
import { Bar, CartesianGrid, ComposedChart, Line, LineChart, XAxis, YAxis } from "recharts";
import { AlertTriangle, ArrowUpRight, Lightbulb, TrendingUp } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Section } from "./section";
import { KEY_INSIGHTS, OUTPUTS, SCENARIOS, type Scenario } from "@/lib/forecast-data";
import { cn } from "@/lib/utils";

const salesConfig = {
  netSales: { label: "Net sales ($m)", color: "var(--color-navy-500)" },
  share: { label: "Share of molecule (%)", color: "var(--color-gold-500)" },
} satisfies ChartConfig;

const scenarioConfig = {
  base: { label: "Base case", color: "var(--color-navy-500)" },
  upside: { label: "Upside", color: "var(--color-gold-500)" },
  downside: { label: "Downside", color: "var(--color-navy-300)" },
} satisfies ChartConfig;

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border bg-card px-5 py-4">
      <p className="text-xs font-medium tracking-wide text-muted-foreground">{label}</p>
      <p className="tabular mt-1.5 text-2xl font-semibold tracking-tight text-navy-800">{value}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

function ForecastTab() {
  const [scenario, setScenario] = useState<Scenario>("base");
  const rows = OUTPUTS[scenario];
  const last = rows[rows.length - 1];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border bg-card p-1" role="radiogroup" aria-label="Scenario">
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              role="radio"
              aria-checked={scenario === s.id}
              onClick={() => setScenario(s.id)}
              className={cn(
                "rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors",
                scenario === s.id ? "bg-navy-500 text-white" : "text-navy-600 hover:bg-navy-50",
              )}
            >
              {s.name}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{SCENARIOS.find((s) => s.id === scenario)?.note}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="2031 net sales" value={`$${last.netSales}m`} sub="Sandoz only" />
        <Kpi label="Cumulative 2027–31" value={`$${sum(rows.map((r) => r.netSales)).toLocaleString()}m`} sub="Net sales" />
        <Kpi label="2031 volume" value={`${(last.volume / 1000).toFixed(2)}m units`} />
        <Kpi label={`${last.year} share`} value={`${last.share}%`} sub="Of molecule volume; peak may occur later" />
      </div>

      <Section title="Net sales and share" description="Sandoz forecast only; competitor share is not modelled.">
        <ChartContainer config={salesConfig} className="h-[300px] w-full">
          <ComposedChart data={rows} margin={{ left: 0, right: 0, top: 8 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="year" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis yAxisId="l" tickLine={false} axisLine={false} width={48} tickFormatter={(v) => `$${v}m`} />
            <YAxis yAxisId="r" orientation="right" tickLine={false} axisLine={false} width={40} domain={[0, 50]} tickFormatter={(v) => `${v}%`} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar yAxisId="l" dataKey="netSales" fill="var(--color-netSales)" radius={[4, 4, 0, 0]} maxBarSize={56} />
            <Line yAxisId="r" dataKey="share" stroke="var(--color-share)" strokeWidth={2.5} dot={{ r: 3 }} />
          </ComposedChart>
        </ChartContainer>
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Year</TableHead>
              <TableHead className="text-right">Volume (k units)</TableHead>
              <TableHead className="text-right">Share</TableHead>
              <TableHead className="text-right">Gross sales ($m)</TableHead>
              <TableHead className="text-right">Net sales ($m)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.year}>
                <TableCell className="font-medium">{r.year}</TableCell>
                <TableCell className="tabular text-right">{r.volume.toLocaleString()}</TableCell>
                <TableCell className="tabular text-right">{r.share}%</TableCell>
                <TableCell className="tabular text-right">{r.gross}</TableCell>
                <TableCell className="tabular text-right font-semibold text-navy-800">{r.netSales}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>
    </div>
  );
}

function ScenarioTab() {
  const data = OUTPUTS.base.map((r, i) => ({
    year: r.year,
    base: r.netSales,
    upside: OUTPUTS.upside[i].netSales,
    downside: OUTPUTS.downside[i].netSales,
  }));
  const baseTotal = sum(OUTPUTS.base.map((r) => r.netSales));
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-5 py-4">
        <div>
          <p className="text-sm font-semibold text-navy-800">Detailed comparison</p>
          <p className="text-xs text-muted-foreground">Current value against base, by KPI, country, and year.</p>
        </div>
        <Link href="/scenario-comparison" className={cn(buttonVariants())}>
          Scenario comparison
          <ArrowUpRight />
        </Link>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {SCENARIOS.map((s) => {
          const total = sum(OUTPUTS[s.id].map((r) => r.netSales));
          const diff = total - baseTotal;
          return (
            <div key={s.id} className="rounded-xl border bg-card px-5 py-4">
              <p className="text-sm font-semibold text-navy-800">{s.name}</p>
              <p className="text-xs text-muted-foreground">{s.note}</p>
              <p className="tabular mt-3 text-2xl font-semibold text-navy-800">${total.toLocaleString()}m</p>
              <p className={cn("tabular text-xs font-medium", diff > 0 ? "text-navy-500" : diff < 0 ? "text-gold-700" : "text-muted-foreground")}>
                {diff === 0 ? "Reference scenario" : `${diff > 0 ? "+" : "−"}$${Math.abs(diff)}m vs. base`}
              </p>
            </div>
          );
        })}
      </div>
      <Section title="Net sales by scenario" description="USD millions, 2027–2031">
        <ChartContainer config={scenarioConfig} className="h-[300px] w-full">
          <LineChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="year" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={(v) => `$${v}m`} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            <Line dataKey="upside" stroke="var(--color-upside)" strokeWidth={2.5} strokeDasharray="5 4" dot={false} />
            <Line dataKey="base" stroke="var(--color-base)" strokeWidth={3} dot={{ r: 3 }} />
            <Line dataKey="downside" stroke="var(--color-downside)" strokeWidth={2.5} strokeDasharray="5 4" dot={false} />
          </LineChart>
        </ChartContainer>
      </Section>
    </div>
  );
}

function Slider({
  label, value, min, max, step = 1, suffix, onChange,
}: { label: string; value: number; min: number; max: number; step?: number; suffix: string; onChange: (n: number) => void }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between text-sm">
        <span className="font-medium text-navy-800">{label}</span>
        <span className="tabular font-semibold text-navy-500">{value}{suffix}</span>
      </span>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-navy-100 accent-gold-500"
      />
    </label>
  );
}

function SimulatorTab({ forecastId }: { forecastId?: string }) {
  const [peak, setPeak] = useState(33);
  const [discount, setDiscount] = useState(32);
  const [rebates, setRebates] = useState(14);

  const price = (1 - discount / 100) * (1 - rebates / 100);
  const basePrice = (1 - 0.32) * (1 - 0.14);
  const factor = (peak / 33) * (price / basePrice);
  const sim = OUTPUTS.base.map((r) => ({ year: r.year, base: r.netSales, simulated: Math.round(r.netSales * factor) }));
  const simTotal = sum(sim.map((s) => s.simulated));
  const baseTotal = sum(sim.map((s) => s.base));
  const diff = simTotal - baseTotal;

  const cfg = {
    base: { label: "Base case", color: "var(--color-navy-300)" },
    simulated: { label: "Simulated", color: "var(--color-gold-500)" },
  } satisfies ChartConfig;

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <Section className="lg:col-span-2" title="Adjust assumptions" description="Drag to see the effect on net sales instantly.">
        <p className="rounded-lg border border-dashed bg-muted/40 px-3 py-2 text-xs leading-5 text-muted-foreground">
          This simulation is yours alone and is not saved. It does not change the working forecast or the Source of Truth.
          {forecastId && forecastId !== "new" && (
            <> To keep a what-if under your name, build it in <Link href={`/governance/${forecastId}#my-scenarios`} className="font-semibold text-navy-600 underline">My scenarios</Link>: it stays private until you submit it.</>
          )}
        </p>
        <div className="space-y-6">
          <Slider label="Peak penetration" value={peak} min={15} max={50} suffix="%" onChange={setPeak} />
          <Slider label="Discount vs. originator" value={discount} min={10} max={55} suffix="%" onChange={setDiscount} />
          <Slider label="SDZ rebates" value={rebates} min={0} max={30} suffix="%" onChange={setRebates} />
        </div>
        <button
          onClick={() => { setPeak(33); setDiscount(32); setRebates(14); }}
          className="text-sm font-medium text-navy-500 hover:underline"
        >
          Reset to base case
        </button>
        <div className="rounded-xl bg-navy-800 px-5 py-4 text-white">
          <p className="text-xs tracking-wide text-navy-200">Cumulative 2027–31 net sales</p>
          <p className="tabular mt-1 text-3xl font-semibold">${simTotal.toLocaleString()}m</p>
          <p className={cn("tabular text-sm", diff >= 0 ? "text-gold-300" : "text-navy-200")}>
            {diff === 0 ? "Matches base case" : `${diff > 0 ? "+" : "−"}$${Math.abs(diff)}m vs. base`}
          </p>
        </div>
      </Section>
      <Section className="lg:col-span-3" title="Simulated versus base" description="Net sales, USD millions">
        <ChartContainer config={cfg} className="h-[340px] w-full">
          <LineChart data={sim} margin={{ left: 0, right: 8, top: 8 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="year" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={(v) => `$${v}m`} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            <Line dataKey="base" stroke="var(--color-base)" strokeWidth={2.5} strokeDasharray="5 4" dot={false} />
            <Line dataKey="simulated" stroke="var(--color-simulated)" strokeWidth={3} dot={{ r: 3 }} />
          </LineChart>
        </ChartContainer>
      </Section>
    </div>
  );
}

function InsightsTab() {
  const icons = { positive: TrendingUp, neutral: Lightbulb, caution: AlertTriangle } as const;
  const tone = { positive: "bg-navy-50 text-navy-500", neutral: "bg-gold-50 text-gold-700", caution: "bg-gold-100 text-gold-800" } as const;
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {KEY_INSIGHTS.map((k) => {
        const Icon = icons[k.tone as keyof typeof icons];
        return (
          <div key={k.title} className="rounded-xl border bg-card p-5">
            <span className={cn("flex size-9 items-center justify-center rounded-lg", tone[k.tone as keyof typeof tone])}>
              <Icon className="size-4" />
            </span>
            <p className="mt-4 text-sm font-semibold leading-snug text-navy-800">{k.title}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{k.body}</p>
          </div>
        );
      })}
    </div>
  );
}

export type OutputsTab = "forecast" | "scenarios" | "simulator" | "insights";

export function OutputsStep({ initialTab = "forecast", forecastId }: { initialTab?: OutputsTab; forecastId?: string }) {
  return (
    <Tabs key={initialTab} defaultValue={initialTab} className="gap-6">
      <TabsList variant="line" className="w-full justify-start">
        <TabsTrigger value="forecast" className="flex-none px-4">Forecast</TabsTrigger>
        <TabsTrigger value="scenarios" className="flex-none px-4">Scenario Comparison</TabsTrigger>
        <TabsTrigger value="simulator" className="flex-none px-4">Simulator</TabsTrigger>
        <TabsTrigger value="insights" className="flex-none px-4">Key insights</TabsTrigger>
      </TabsList>
      <TabsContent value="forecast"><ForecastTab /></TabsContent>
      <TabsContent value="scenarios"><ScenarioTab /></TabsContent>
      <TabsContent value="simulator"><SimulatorTab forecastId={forecastId} /></TabsContent>
      <TabsContent value="insights"><InsightsTab /></TabsContent>
    </Tabs>
  );
}
