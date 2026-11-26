"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bar, BarChart, CartesianGrid, ReferenceLine, Tooltip, XAxis, YAxis } from "recharts";
import { ChevronDown, X } from "lucide-react";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  FY_MAX,
  PEAK_YEAR,
  formatSigned,
  kpiOption,
  sensitivityCountries,
  sensitivityTornado,
  type TornadoBar,
} from "@/lib/scenario-comparison-data";

const chartConfig = {
  downsideImpact: { label: "Downside", color: "var(--chart-5)" },
  upsideImpact: { label: "Upside", color: "var(--chart-3)" },
} satisfies ChartConfig;

function RadioMark({ selected }: { selected: boolean }) {
  return (
    <span
      className={cn(
        "flex size-4 shrink-0 items-center justify-center rounded-full border-2",
        selected ? "border-navy-500" : "border-navy-300",
      )}
      aria-hidden="true"
    >
      {selected ? <span className="size-2 rounded-full bg-navy-500" /> : null}
    </span>
  );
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
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.id === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn("relative block min-w-0", open && "z-40")}>
      <span className="mb-1.5 block text-xs font-semibold text-navy-500">{label}</span>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          "flex h-12 w-full items-center gap-2.5 rounded-xl border-2 bg-white px-3 text-left shadow-sm outline-none transition-colors",
          open ? "border-navy-500 ring-4 ring-navy-500/10" : "border-navy-200 hover:border-navy-500",
        )}
      >
        <span className="min-w-0 flex-1 truncate text-sm font-semibold text-navy-800">{selected?.name}</span>
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-full transition-colors",
            open ? "bg-gold-400 text-navy-800" : "bg-navy-500 text-white",
          )}
        >
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
        </span>
      </button>
      {open ? (
        <ul className="absolute z-30 mt-2 max-h-72 w-full overflow-auto rounded-xl border border-navy-200 bg-white py-1.5 shadow-xl">
          {options.map((option) => {
            const active = option.id === value;
            return (
              <li key={option.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(option.id);
                    setOpen(false);
                  }}
                  className={cn(
                    "mx-1.5 flex w-[calc(100%-0.75rem)] items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left text-sm text-navy-800",
                    active ? "bg-navy-50 font-semibold" : "hover:bg-gold-50",
                  )}
                >
                  <RadioMark selected={active} />
                  <span className="min-w-0 flex-1 truncate">{option.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

export function SensitivityAnalysis() {
  const router = useRouter();
  const countries = sensitivityCountries();
  const [country, setCountry] = useState(countries.find((item) => item.id === "us")?.id ?? countries[0]?.id ?? "us");
  const [year, setYear] = useState(String(PEAK_YEAR));
  const kpiMeta = kpiOption("net-sales");
  const yearOptions = Array.from({ length: FY_MAX - 2026 + 1 }, (_, index) => 2026 + index).map((item) => ({
    id: String(item),
    name: item === PEAK_YEAR ? `${item} (peak year)` : String(item),
  }));
  const tornado = useMemo(() => sensitivityTornado(country, Number(year)), [country, year]);

  return (
    <div className="mx-auto flex min-h-full max-w-[1400px] flex-col rounded-xl border bg-card shadow-sm">
      <header className="flex items-start justify-between gap-4 border-b px-5 py-4">
        <div>
          <h1 className="text-lg font-bold leading-[1.3] tracking-[-0.01em] text-navy-800">Sensitivity Analysis</h1>
          <p className="mt-1 max-w-2xl text-sm leading-[1.4] text-muted-foreground">
            Each bar shows how far L+10 net sales move from the Base case when that driver sits at its downside value (left) or its upside value (right), with every other driver at Base. The longest bar is the driver that matters most.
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
        <div className="grid gap-4 rounded-xl border border-navy-100 bg-navy-50 p-3 sm:grid-cols-2">
          <FilterSelect label="Country" value={country} options={countries} onChange={setCountry} />
          <FilterSelect label="Year" value={year} options={yearOptions} onChange={setYear} />
        </div>
      </div>

      <section className="m-4 rounded-xl border p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-navy-800">Tornado · L+10 net sales · {year}</h2>
            <p className="mt-1 max-w-2xl text-xs leading-[1.4] text-muted-foreground">
              The zero line is the Base case: net sales of USD {tornado[0]?.baseSales.toFixed(1)}m. 2030 is the peak year.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold text-navy-800">
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: "var(--chart-5)" }} />Downside</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: "var(--chart-3)" }} />Upside</span>
          </div>
        </div>
        <ChartContainer config={chartConfig} className="mt-3 aspect-auto h-[280px] w-full">
          <BarChart data={tornado} layout="vertical" margin={{ top: 8, right: 24, left: 8, bottom: 4 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" tickLine={false} axisLine={false} tickFormatter={(value) => formatSigned(Number(value), kpiMeta.axis)} />
            <YAxis type="category" dataKey="assumption" width={140} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "var(--color-navy-800)" }} />
            <ReferenceLine x={0} stroke="var(--color-navy-800)" />
            <Tooltip
              cursor={{ fill: "var(--color-navy-50)" }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const row = payload[0]?.payload as TornadoBar | undefined;
                if (!row) return null;
                return (
                  <div className="rounded-lg border bg-white px-3 py-2 text-xs shadow-md">
                    <p className="font-semibold text-navy-800">{row.assumption}</p>
                    <p className="mt-1">Downside {row.downside} · {row.downsideSales.toFixed(1)}m</p>
                    <p>Base {row.base} · {row.baseSales.toFixed(1)}m</p>
                    <p>Upside {row.upside} · {row.upsideSales.toFixed(1)}m</p>
                  </div>
                );
              }}
            />
            <Bar dataKey="downsideImpact" fill="var(--chart-5)" barSize={14} radius={2} />
            <Bar dataKey="upsideImpact" fill="var(--chart-3)" barSize={14} radius={2} />
          </BarChart>
        </ChartContainer>
      </section>

      <section className="mx-4 mb-4 rounded-xl border border-navy-100 p-3">
        <h2 className="text-sm font-semibold text-navy-800">Driver ranges and impact</h2>
        <p className="mt-1 text-xs leading-[1.4] text-muted-foreground">L+10 net sales, USD m, when that driver is at its downside or upside value. Base case: {tornado[0]?.baseSales.toFixed(1)}. 2030 is the peak year.</p>
        <div className="mt-3 overflow-auto rounded-lg border border-navy-100">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-navy-500 text-white">
                <th className="px-3 py-2.5 text-left font-semibold">Driver</th>
                <th className="px-3 py-2.5 text-center font-semibold">Downside value</th>
                <th className="px-3 py-2.5 text-center font-semibold">Base</th>
                <th className="px-3 py-2.5 text-center font-semibold">Upside value</th>
                <th className="px-3 py-2.5 text-right font-semibold">L+10 net sales, USD m (downside – upside)</th>
              </tr>
            </thead>
            <tbody>
              {tornado.map((row) => (
                <tr key={row.assumption} className="border-t border-navy-100">
                  <td className="px-3 py-2.5 font-semibold text-navy-800">{row.assumption}</td>
                  <td className="px-3 py-2.5 text-center">{row.downside}</td>
                  <td className="px-3 py-2.5 text-center">{row.base}</td>
                  <td className="px-3 py-2.5 text-center">{row.upside}</td>
                  <td className="px-3 py-2.5 text-right tabular">{row.downsideSales.toFixed(1)} – {row.upsideSales.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="mt-auto flex justify-end gap-2 border-t px-5 py-4">
        <Button variant="outline" size="lg" onClick={() => router.push("/scenario-comparison")}>
          Back
        </Button>
      </footer>
    </div>
  );
}
