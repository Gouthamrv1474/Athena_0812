"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Info, Lock, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Field, Section, inputClass } from "./section";
import { GEOGRAPHY_MAPPING, getForecast } from "@/lib/forecast-data";
import { cn } from "@/lib/utils";

const CATEGORIES = ["Biosimilar", "Generic", "GLP", "Anti-infective"];
const PROGRAMS = [
  { id: "initial", label: "Initial", hint: "First forecast for the asset" },
  { id: "l3", label: "L-3", hint: "Three years before launch" },
  { id: "post", label: "After L-3", hint: "Within three years of launch" },
];
const CLUSTERS = ["Direct market", "EUR", "Cluster 1", "Cluster 2", "Scale-up of EU5"];

export function ConfigurationForm() {
  const { id } = useParams<{ id: string }>();
  const forecast = getForecast(id);
  const mapping = forecast?.id === "sdz-ustekinumab" ? GEOGRAPHY_MAPPING : [];
  const [category, setCategory] = useState<string>(forecast?.category ?? "Biosimilar");
  const [program, setProgram] = useState("l3");
  const [scenarios, setScenarios] = useState(["Upside", "Downside"]);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-5">
        <Section
          className="lg:col-span-3"
          title="Product information"
          description="Identify what is being forecast. These values label every later step."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Product name">
              <input className={inputClass} defaultValue={forecast?.product ?? ""} />
            </Field>
            <Field label="Molecule">
              <input className={inputClass} defaultValue={forecast?.molecule ?? ""} />
            </Field>
            <Field label="Therapy area" hint="e.g. Rare disease, Immunology">
              <input className={inputClass} defaultValue={forecast?.therapyArea ?? ""} />
            </Field>
            <Field label="Indication" hint="e.g. ALS, Plaque psoriasis">
              <input className={inputClass} defaultValue={forecast?.indication ?? ""} />
            </Field>
            <Field label="Workstream" hint="Optional grouping, such as a therapy-area workstream">
              <input className={inputClass} placeholder="Immunology biosimilars" />
            </Field>
            <Field label="Forecast cycle" hint="Provided by BD / PM / Launch Management">
              <div className={cn(inputClass, "flex items-center justify-between bg-muted text-muted-foreground")}>
                Q4 2026 <Lock className="size-3.5" />
              </div>
            </Field>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-navy-800">Product category</p>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Product category">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  role="radio"
                  aria-checked={category === c}
                  onClick={() => setCategory(c)}
                  className={cn(
                    "rounded-lg border px-3.5 py-1.5 text-sm font-medium transition-colors",
                    category === c ? "border-navy-500 bg-navy-500 text-white" : "bg-card text-navy-600 hover:bg-navy-50",
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </Section>

        <div className="space-y-6 lg:col-span-2">
          <Section title="Program details" description="Sets how much history and which method the forecast starts from.">
            <div className="space-y-2" role="radiogroup" aria-label="Program stage">
              {PROGRAMS.map((p) => (
                <button
                  key={p.id}
                  role="radio"
                  aria-checked={program === p.id}
                  onClick={() => setProgram(p.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors",
                    program === p.id ? "border-gold-500 bg-gold-50" : "hover:bg-navy-50",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-4 items-center justify-center rounded-full border-2",
                      program === p.id ? "border-gold-500" : "border-navy-200",
                    )}
                  >
                    {program === p.id && <span className="size-2 rounded-full bg-gold-500" />}
                  </span>
                  <span>
                    <span className="block text-sm font-medium text-navy-800">{p.label}</span>
                    <span className="text-xs text-muted-foreground">{p.hint}</span>
                  </span>
                </button>
              ))}
            </div>
            <Field label="Forecast horizon">
              <select className={inputClass} defaultValue="5">
                <option value="5">5 years from launch</option>
                <option value="6">6 years from launch</option>
                <option value="10">10 years from launch</option>
              </select>
            </Field>
          </Section>

          <Section title="Scenarios" description="The base case is always included.">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-navy-500 text-white">
                <Lock className="size-3" /> Base case
              </Badge>
              {scenarios.map((s) => (
                <Badge key={s} variant="outline" className="border-navy-200 text-navy-600">
                  {s}
                </Badge>
              ))}
              <button
                onClick={() => setScenarios((cur) => [...cur, `Scenario ${cur.length + 2}`])}
                className="inline-flex items-center gap-1 rounded-full border border-dashed border-navy-300 px-2.5 py-0.5 text-xs font-medium text-navy-500 hover:bg-navy-50"
              >
                <Plus className="size-3" /> Add
              </button>
            </div>
          </Section>
        </div>
      </div>

      <Section
        title="Geography & market mapping"
        description="Map each country to a cluster. Mapping is user-defined because it differs from country to country."
        action={
          <button className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium text-navy-600 hover:bg-navy-50">
            <Plus className="size-4" /> Add country
          </button>
        }
      >
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Country / region</TableHead>
              <TableHead>Mapped to</TableHead>
              <TableHead>Market type</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {mapping.map((g) => (
              <TableRow key={g.country}>
                <TableCell className="font-medium text-navy-800">{g.country}</TableCell>
                <TableCell>
                  <select
                    aria-label={`Cluster for ${g.country}`}
                    defaultValue={g.cluster}
                    className="h-8 rounded-md border border-input bg-card px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
                  >
                    {CLUSTERS.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={cn(
                      "border-transparent",
                      g.type === "Primary" ? "bg-navy-100 text-navy-600" : "bg-gold-100 text-gold-800",
                    )}
                  >
                    {g.type}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
            {!mapping.length && <TableRow><TableCell colSpan={3} className="text-muted-foreground">No country mapping saved for this forecast.</TableCell></TableRow>}
          </TableBody>
        </Table>
        <p className="flex items-start gap-2 rounded-lg bg-navy-50 px-3.5 py-3 text-xs leading-relaxed text-navy-600">
          <Info className="mt-0.5 size-3.5 shrink-0 text-navy-400" />
          Secondary markets are scaled up from a primary set. Here, EU5 is forecast directly and Rest of Europe is derived with a scale-up factor.
        </p>
      </Section>
    </div>
  );
}
