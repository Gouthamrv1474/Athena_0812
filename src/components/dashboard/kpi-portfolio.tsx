"use client";

import * as React from "react";
import { Banknote, Globe2, Package, Users, type LucideIcon } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import { StatTile, type StatAccent } from "@/components/persona/stat-tile";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CHANNEL_OPTIONS,
  DEFAULT_SELECTION,
  DEFAULT_YEAR,
  KPI_CONFIG,
  SKU_OPTIONS,
  SCOPES,
  YEARS,
  getRows,
  type Metric,
  type Scope,
  type Selection,
} from "@/lib/kpi-portfolio-data";
import { cn } from "@/lib/utils";

const KPI_STYLE: Record<Metric, { icon: LucideIcon; accent: StatAccent }> = {
  market: { icon: Globe2, accent: "navy" },
  patients: { icon: Users, accent: "gold" },
  volume: { icon: Package, accent: "navy" },
  sales: { icon: Banknote, accent: "gold" },
};

const chartConfig = { sales: { label: "Sales ($m)", color: "var(--color-navy-500)" } } satisfies ChartConfig;

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

export function KpiPortfolio({
  scope: controlledScope,
  showNavigation = true,
}: {
  scope?: Scope;
  showNavigation?: boolean;
} = {}) {
  const [scopeState, setScopeState] = React.useState<Scope>(controlledScope ?? "portfolio");
  const scope = controlledScope ?? scopeState;
  const setScope = (next: Scope) => setScopeState(next);
  const [sel, setSel] = React.useState<Selection>(DEFAULT_SELECTION);
  const [year, setYear] = React.useState<number>(DEFAULT_YEAR);
  const [picked, setPicked] = React.useState<string | null>(null);

  const rows = React.useMemo(() => getRows(scope, sel, year), [scope, sel, year]);
  const total = (m: Metric) => rows.reduce((t, r) => t + r[m], 0);
  const noun = SCOPES.find((s) => s.id === scope)!.noun;
  const filtered = sel.sku !== "all" || sel.channels.length > 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        {showNavigation ? (
        <Tabs
          value={scope}
          onValueChange={(v) => {
            setScope(v as Scope);
            setPicked(null);
          }}
        >
          <TabsList aria-label="Scope">
            {SCOPES.map((s) => (
              <TabsTrigger key={s.id} value={s.id} className="px-3">{s.label}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        ) : null}
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            Selling unit
            <Select
              value={sel.sku}
              onValueChange={(v) => setSel((s) => ({ ...s, sku: v as string }))}
              items={SKU_OPTIONS.map((o) => ({ value: o.id, label: o.label }))}
            >
              <SelectTrigger className="min-w-32 bg-card text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SKU_OPTIONS.map((o) => (
                  <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            Channel
            <Select
              multiple
              value={sel.channels}
              onValueChange={(v) => setSel((s) => ({ ...s, channels: v as string[] }))}
              items={CHANNEL_OPTIONS.map((o) => ({ value: o.id, label: o.label }))}
            >
              <SelectTrigger className="min-w-40 bg-card text-foreground">
                <SelectValue>
                  {(v: string[]) =>
                    v.length === 0
                      ? "All channels"
                      : v.length <= 2
                        ? v.map((id) => CHANNEL_OPTIONS.find((o) => o.id === id)?.label).join(", ")
                        : `${v.length} channels`
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {CHANNEL_OPTIONS.map((o) => (
                  <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          {filtered && (
            <button
              onClick={() => setSel(DEFAULT_SELECTION)}
              className="text-xs font-medium text-navy-500 underline-offset-2 hover:underline"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {KPI_CONFIG.map((k) => (
          <StatTile
            key={k.key}
            icon={KPI_STYLE[k.key].icon}
            accent={KPI_STYLE[k.key].accent}
            label={k.label}
            value={k.unit === "$m" ? `$${fmt(total(k.key))}m` : `${fmt(total(k.key))}k`}
            note={`${k.note}, ${year}`}
          />
        ))}
      </section>

      <Card>
        <CardHeader className="flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>Portfolio by {scope === "portfolio" ? "CCO Platform" : noun}</CardTitle>
            <CardDescription>Illustrative values. Select a row to highlight it.</CardDescription>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            Year
            <Select
              value={year}
              onValueChange={(v) => setYear(v as number)}
              items={YEARS.map((y) => ({ value: y, label: String(y) }))}
            >
              <SelectTrigger className="min-w-24 bg-card text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {YEARS.map((y) => (
                  <SelectItem key={y} value={y}>{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
        </CardHeader>
        <CardContent className="grid gap-6 xl:grid-cols-5">
          <ChartContainer config={chartConfig} className="h-[280px] w-full xl:col-span-2">
            <BarChart data={rows} layout="vertical" margin={{ left: 0, right: 8, top: 4 }}>
              <CartesianGrid horizontal={false} strokeDasharray="3 3" />
              <XAxis type="number" tickLine={false} axisLine={false} tickFormatter={(v) => `$${v}m`} />
              <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={104} />
              <ChartTooltip content={<ChartTooltipContent />} cursor={{ fill: "var(--color-navy-50)" }} />
              <Bar dataKey="sales" radius={[0, 4, 4, 0]} onClick={(d) => setPicked((p) => (p === d.id ? null : (d.id ?? null)))}>
                {rows.map((r) => (
                  <Cell
                    key={r.id}
                    className="cursor-pointer"
                    fill={picked && picked !== r.id ? "var(--color-navy-200)" : "var(--color-navy-500)"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>

          <div className="overflow-x-auto xl:col-span-3">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="capitalize">{noun}</TableHead>
                  {KPI_CONFIG.map((k) => (
                    <TableHead key={k.key} className="text-right">{k.label} ({k.unit})</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow
                    key={r.id}
                    onClick={() => setPicked((p) => (p === r.id ? null : r.id))}
                    data-state={picked === r.id ? "selected" : undefined}
                    className={cn("cursor-pointer", picked === r.id && "bg-gold-50")}
                  >
                    <TableCell>
                      <p className="font-medium text-navy-800">{r.name}</p>
                      <p className="text-xs text-muted-foreground">{r.sub}</p>
                    </TableCell>
                    {KPI_CONFIG.map((k) => (
                      <TableCell key={k.key} className="tabular text-right">
                        {fmt(r[k.key])}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
