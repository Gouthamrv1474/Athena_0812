"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Bar, BarChart, CartesianGrid, ReferenceLine, Tooltip, XAxis, YAxis } from "recharts";
import { X } from "lucide-react";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import { Button } from "@/components/ui/button";
import {
  CHANNELS,
  INPUT_FLOW,
  KPI_OPTIONS,
  SKUS,
  buildSensitivity,
  formatSigned,
  kpiOption,
  sensitivityCountries,
  type AssumptionUnit,
  type KpiId,
  type SensitivityRow,
} from "@/lib/scenario-comparison-data";

const chartConfig = {
  lowImpact: { label: "Low case", color: "var(--chart-5)" },
  highImpact: { label: "High case", color: "var(--chart-3)" },
} satisfies ChartConfig;

function formatInput(value: number, unit: AssumptionUnit, label?: string) {
  if (unit === "text") return label ?? "";
  if (unit === "percent") return `${value}%`;
  if (unit === "months") return `${value} mo`;
  if (unit === "days") return `${value} days`;
  if (unit === "mg") return `${value} mg`;
  if (unit === "currency") return `$${value.toLocaleString("en-US")}`;
  if (unit === "number") return value.toLocaleString("en-US");
  return String(value);
}

function inputText(row: SensitivityRow, which: "base" | "low" | "high") {
  if (which === "base") return formatInput(row.base, row.unit, row.baseLabel);
  if (which === "low") return formatInput(row.low, row.unit, row.lowLabel ?? row.baseLabel);
  return formatInput(row.high, row.unit, row.highLabel ?? row.baseLabel);
}

function moved(row: SensitivityRow, which: "low" | "high") {
  if (row.unit === "text") {
    const label = which === "low" ? row.lowLabel : row.highLabel;
    return Boolean(label && label !== row.baseLabel);
  }
  return (which === "low" ? row.low : row.high) !== row.base;
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { id: string; name: string }[];
  onChange: (next: string) => void;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-xs font-semibold text-navy-500">{label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full rounded-xl border-2 border-navy-200 bg-white px-3 text-sm font-semibold text-navy-800 outline-none hover:border-navy-500 focus:border-navy-500"
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function SensitivityAnalysis() {
  const router = useRouter();
  const countries = sensitivityCountries();
  const [country, setCountry] = useState(countries[0]?.id ?? "us");
  const [sku, setSku] = useState(SKUS[0]?.id ?? "10mg");
  const [channel, setChannel] = useState(CHANNELS[0]?.id ?? "retail");
  const [kpi, setKpi] = useState<KpiId>("net-sales");
  const [assumption, setAssumption] = useState("all");
  const kpiMeta = kpiOption(kpi);

  const result = useMemo(
    () => buildSensitivity({ countryId: country, sliceId: sku, channelId: channel, kpi }),
    [country, sku, channel, kpi],
  );
  const steps = INPUT_FLOW.map((step, index) => ({
    ...step,
    index,
    rows: result.rows.filter((row) => row.stepId === step.id),
  })).filter((step) => step.rows.length > 0);
  const assumptionOptions = [{ id: "all", name: "Select All" }, ...steps.map((step) => ({ id: step.id, name: step.label }))];
  const selectedAssumption = assumptionOptions.some((option) => option.id === assumption) ? assumption : "all";
  const visibleSteps = selectedAssumption === "all" ? steps : steps.filter((step) => step.id === selectedAssumption);
  const tornado = result.rows
    .filter((row) => (selectedAssumption === "all" || row.stepId === selectedAssumption) && (row.lowImpact !== 0 || row.highImpact !== 0))
    .sort((left, right) => Math.max(Math.abs(right.lowImpact), Math.abs(right.highImpact)) - Math.max(Math.abs(left.lowImpact), Math.abs(left.highImpact)));

  return (
    <div className="mx-auto flex min-h-full max-w-[1400px] flex-col rounded-xl border bg-card shadow-sm">
      <header className="flex items-start justify-between gap-4 border-b px-5 py-4">
        <div>
          <h1 className="text-lg font-bold leading-[1.3] tracking-[-0.01em] text-navy-800">Sensitivity Analysis</h1>
          <p className="mt-1 max-w-2xl text-sm leading-[1.4] text-muted-foreground">
            Which inputs move the forecast. The tornado ranks the Low case and the High case against Base, using the same assumption tables as Scenario Comparison.
          </p>
        </div>
        <button
          type="button"
          aria-label="Close sensitivity analysis"
          onClick={() => router.push("/scenario-comparison")}
          className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-navy-800"
        >
          <X className="size-4" />
        </button>
      </header>

      <div className="px-5 pt-4">
        <div className="grid gap-4 rounded-xl border border-navy-100 bg-navy-50 p-3 sm:grid-cols-2 lg:grid-cols-5">
          <FilterSelect label="Country" value={country} options={countries} onChange={setCountry} />
          <FilterSelect label="Assumption" value={selectedAssumption} options={assumptionOptions} onChange={setAssumption} />
          <FilterSelect label="SKU" value={sku} options={SKUS} onChange={setSku} />
          <FilterSelect label="Channel" value={channel} options={CHANNELS} onChange={setChannel} />
          <FilterSelect
            label="KPI"
            value={kpi}
            options={KPI_OPTIONS.map((item) => ({ id: item.id, name: item.label }))}
            onChange={(next) => setKpi(next as KpiId)}
          />
        </div>
      </div>

      <section className="m-4 rounded-xl border p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-navy-800">Tornado · {kpiMeta.label}</h2>
            <p className="mt-1 max-w-2xl text-xs leading-[1.4] text-muted-foreground">
              Base {kpiMeta.label.toLowerCase()} for 2026–2031 is {formatSigned(result.baseValue, kpiMeta.axis).replace(/^\+/, "")}. A bar to the left is the Low case. A bar to the right is the High case. Inputs that stay the same in both cases, including Historical Market Volume when it is unchanged, stay off this chart and remain in the table below.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold text-navy-800">
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: "var(--chart-5)" }} />Low case</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: "var(--chart-3)" }} />High case</span>
          </div>
        </div>
        {tornado.length === 0 ? (
          <p className="mt-4 text-sm text-navy-800">No Low or High edits for this country, so nothing moves the forecast.</p>
        ) : (
          <ChartContainer config={chartConfig} className="mt-3 aspect-auto w-full" style={{ height: Math.max(280, tornado.length * 36) }}>
            <BarChart data={tornado} layout="vertical" margin={{ top: 8, right: 24, left: 8, bottom: 4 }}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" tickLine={false} axisLine={false} tickFormatter={(value) => formatSigned(Number(value), kpiMeta.axis)} />
              <YAxis type="category" dataKey="assumption" width={188} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--color-navy-800)" }} />
              <ReferenceLine x={0} stroke="var(--color-navy-800)" />
              <Tooltip
                cursor={{ fill: "var(--color-navy-50)" }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const row = payload[0]?.payload as SensitivityRow | undefined;
                  if (!row) return null;
                  return (
                    <div className="rounded-lg border bg-white px-3 py-2 text-xs shadow-md">
                      <p className="font-semibold text-navy-800">{row.assumption}</p>
                      <p className="mt-1 text-muted-foreground">{row.year} · {row.detail}</p>
                      <p className="mt-1">Low {formatSigned(row.lowImpact, kpiMeta.axis)}</p>
                      <p>High {formatSigned(row.highImpact, kpiMeta.axis)}</p>
                    </div>
                  );
                }}
              />
              <Bar dataKey="lowImpact" fill="var(--chart-5)" barSize={8} radius={2} />
              <Bar dataKey="highImpact" fill="var(--chart-3)" barSize={8} radius={2} />
            </BarChart>
          </ChartContainer>
        )}
      </section>

      <section className="mx-4 mb-4 space-y-4">
        {visibleSteps.map((step) => (
          <div key={step.id} className="rounded-xl border border-navy-100 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-black">{step.index + 1}. {step.label}</h3>
              <span className="rounded-full bg-navy-50 px-2.5 py-1 text-[11px] font-semibold text-navy-500">{step.detail}</span>
            </div>
            <div className="mt-2 overflow-auto rounded-lg border border-navy-100">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-navy-500 text-white">
                    <th className="px-3 py-2.5 text-left font-semibold whitespace-nowrap">Assumption</th>
                    <th className="px-3 py-2.5 text-center font-semibold whitespace-nowrap">Year</th>
                    <th className="px-3 py-2.5 text-center font-semibold whitespace-nowrap">Base</th>
                    <th className="px-3 py-2.5 text-center font-semibold whitespace-nowrap">Low case</th>
                    <th className="px-3 py-2.5 text-center font-semibold whitespace-nowrap">High case</th>
                    <th className="px-3 py-2.5 text-right font-semibold whitespace-nowrap">Low impact</th>
                    <th className="px-3 py-2.5 text-right font-semibold whitespace-nowrap">High impact</th>
                  </tr>
                </thead>
                <tbody>
                  {step.rows.map((row) => (
                    <tr key={row.key} className="border-t border-navy-100">
                      <td className="px-3 py-2.5 font-semibold text-navy-800">
                        {row.assumption}
                        <div className="font-normal text-muted-foreground">{row.detail}</div>
                      </td>
                      <td className="px-3 py-2.5 text-center">{row.year}</td>
                      <td className="px-3 py-2.5 text-center">{inputText(row, "base")}</td>
                      <td className={moved(row, "low") ? "bg-gold-50 px-3 py-2.5 text-center font-semibold text-gold-800" : "px-3 py-2.5 text-center"}>
                        {inputText(row, "low")}
                      </td>
                      <td className={moved(row, "high") ? "bg-gold-50 px-3 py-2.5 text-center font-semibold text-gold-800" : "px-3 py-2.5 text-center"}>
                        {inputText(row, "high")}
                      </td>
                      <td className="px-3 py-2.5 text-right">{row.lowImpact === 0 ? "—" : formatSigned(row.lowImpact, kpiMeta.axis)}</td>
                      <td className="px-3 py-2.5 text-right">{row.highImpact === 0 ? "—" : formatSigned(row.highImpact, kpiMeta.axis)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </section>

      <footer className="mt-auto flex justify-end gap-2 border-t px-5 py-4">
        <Button variant="outline" size="lg" onClick={() => router.push("/scenario-comparison")}>
          Back
        </Button>
      </footer>
    </div>
  );
}
