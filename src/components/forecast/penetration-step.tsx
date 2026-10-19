"use client";

import { useState } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Badge } from "@/components/ui/badge";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Field, Section, inputClass } from "./section";
import { ANALOGUES, ATTRIBUTES, CURVES, CURVE_METHODS, type CurveMethod } from "@/lib/forecast-data";
import { cn } from "@/lib/utils";

const config = { share: { label: "Sandoz penetration", color: "var(--color-navy-500)" } } satisfies ChartConfig;

export function PenetrationStep() {
  const [method, setMethod] = useState<CurveMethod>("ooe");
  const [custom, setCustom] = useState(CURVES.custom);

  const values = method === "custom" ? custom : CURVES[method];
  const data = values.map((v, i) => ({ year: `Y${i + 1}`, share: v }));
  const peak = Math.max(...values);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <Section title="Launch" description="Penetration is measured from launch.">
          <Field label="Launch date">
            <input type="month" defaultValue="2027-03" className={inputClass} />
          </Field>
          <Field label="Penetration of" hint="Biosimilar / generic penetration replaces class-name wording.">
            <select className={inputClass} defaultValue="bio">
              <option value="bio">Biosimilar penetration</option>
              <option value="gen">Generic penetration</option>
              <option value="glp">GLP penetration</option>
              <option value="anti">Anti-infective penetration</option>
            </select>
          </Field>
          <Field label="Country input">
            <select className={inputClass} defaultValue="intl">
              <option value="intl">Sandoz international markets</option>
              <option value="per">Per country</option>
            </select>
          </Field>
        </Section>

        <Section
          className="lg:col-span-2"
          title="Penetration methodology"
          description="Select how the Sandoz share of molecule volume is generated."
        >
          <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Penetration methodology">
            {CURVE_METHODS.map((m) => (
              <button
                key={m.id}
                role="radio"
                aria-checked={method === m.id}
                onClick={() => setMethod(m.id)}
                className={cn(
                  "rounded-lg border p-3.5 text-left transition-colors",
                  method === m.id ? "border-gold-500 bg-gold-50" : "hover:bg-navy-50",
                )}
              >
                <span className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-navy-800">{m.name}</span>
                  {m.tag && <Badge className="bg-navy-100 text-navy-600">{m.tag}</Badge>}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{m.blurb}</span>
                <span className="mt-2 block text-[11px] font-medium text-navy-400">{m.basis}</span>
              </button>
            ))}
          </div>
        </Section>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Section
          className="lg:col-span-3"
          title="Penetration curve"
          description={`Sandoz share of molecule volume by year since launch. Peak ${peak}%.`}
        >
          <ChartContainer config={config} className="h-[280px] w-full">
            <AreaChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
              <defs>
                <linearGradient id="pen" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-navy-500)" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="var(--color-navy-500)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="year" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis tickLine={false} axisLine={false} width={40} domain={[0, 50]} tickFormatter={(v) => `${v}%`} />
              <ChartTooltip content={<ChartTooltipContent formatter={(v) => `${v}%`} />} />
              <Area dataKey="share" type="monotone" stroke="var(--color-navy-500)" strokeWidth={2.5} fill="url(#pen)" />
            </AreaChart>
          </ChartContainer>
          <div className="grid grid-cols-6 gap-2">
            {data.map((d, i) => (
              <div key={d.year} className="rounded-lg border px-2 py-2 text-center">
                <p className="text-[11px] text-muted-foreground">{d.year}</p>
                {method === "custom" ? (
                  <input
                    aria-label={`Custom penetration ${d.year}`}
                    type="number"
                    min={0}
                    max={100}
                    value={d.share}
                    onChange={(e) => setCustom((c) => c.map((x, j) => (j === i ? Number(e.target.value) : x)))}
                    className="tabular mt-0.5 w-full rounded border border-input bg-card px-1 py-0.5 text-center text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                  />
                ) : (
                  <p className="tabular text-sm font-semibold text-navy-800">{d.share}%</p>
                )}
              </div>
            ))}
          </div>
        </Section>

        <Section
          className="lg:col-span-2"
          title={method === "analogue" ? "Analogue launches" : method === "attribute" ? "Attribute weights" : "Basis"}
          description={
            method === "analogue"
              ? "Closest comparable launches, ranked by match."
              : method === "attribute"
                ? "Weights sum to 100%; scores are 1–5."
                : undefined
          }
        >
          {method === "analogue" && (
            <ul className="space-y-2">
              {ANALOGUES.map((a, i) => (
                <li key={a.name} className={cn("rounded-lg border px-3.5 py-3", i === 0 && "border-gold-500 bg-gold-50")}>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-medium text-navy-800">{a.name}</p>
                    <p className="tabular text-xs font-semibold text-navy-500">{a.match}% match</p>
                  </div>
                  <p className="text-xs text-muted-foreground">Peak share {a.peak}%</p>
                </li>
              ))}
            </ul>
          )}
          {method === "attribute" && (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Attribute</TableHead>
                  <TableHead className="text-right">Weight</TableHead>
                  <TableHead className="text-right">Score</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ATTRIBUTES.map((a) => (
                  <TableRow key={a.name}>
                    <TableCell className="text-sm">{a.name}</TableCell>
                    <TableCell className="tabular text-right">{a.weight}%</TableCell>
                    <TableCell className="tabular text-right font-medium">{a.score}/5</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {method === "ooe" && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              The OOE curve applies Sandoz standard five-year penetration rates observed across international markets. Originator volume is sourced from IQVIA.
            </p>
          )}
          {method === "custom" && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              Edit the yearly values beneath the chart. The curve updates immediately.
            </p>
          )}
        </Section>
      </div>
    </div>
  );
}
