"use client";

import { useRouter } from "next/navigation";
import { Bar, BarChart, CartesianGrid, ReferenceLine, Tooltip, XAxis, YAxis } from "recharts";
import { X } from "lucide-react";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import { Button } from "@/components/ui/button";
import {
  formatSigned,
  kpiOption,
  sensitivityTornado,
  type TornadoBar,
} from "@/lib/scenario-comparison-data";

const chartConfig = {
  lowImpact: { label: "Downside", color: "var(--chart-5)" },
  highImpact: { label: "Upside", color: "var(--chart-3)" },
} satisfies ChartConfig;

export function SensitivityAnalysis() {
  const router = useRouter();
  const kpiMeta = kpiOption("net-sales");
  const tornado = sensitivityTornado();

  return (
    <div className="mx-auto flex min-h-full max-w-[1400px] flex-col rounded-xl border bg-card shadow-sm">
      <header className="flex items-start justify-between gap-4 border-b px-5 py-4">
        <div>
          <h1 className="text-lg font-bold leading-[1.3] tracking-[-0.01em] text-navy-800">Sensitivity Analysis</h1>
          <p className="mt-1 max-w-2xl text-sm leading-[1.4] text-muted-foreground">
            Range tested for each driver and the resulting L+10 net sales. Each bar is that driver at its downside value and its upside value. The longest bar is the driver that matters most.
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

      <section className="m-4 rounded-xl border p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-navy-800">Tornado · L+10 net sales</h2>
            <p className="mt-1 max-w-2xl text-xs leading-[1.4] text-muted-foreground">
              A bar to the left is the downside value. A bar to the right is the upside value. Amounts are USD million versus the middle of that driver’s L+10 range.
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
                    <p>Base {row.base}</p>
                    <p>Upside {row.upside} · {row.upsideSales.toFixed(1)}m</p>
                  </div>
                );
              }}
            />
            <Bar dataKey="lowImpact" fill="var(--chart-5)" barSize={14} radius={2} />
            <Bar dataKey="highImpact" fill="var(--chart-3)" barSize={14} radius={2} />
          </BarChart>
        </ChartContainer>
      </section>

      <section className="mx-4 mb-4 rounded-xl border border-navy-100 p-3">
        <h2 className="text-sm font-semibold text-navy-800">Driver ranges and impact</h2>
        <p className="mt-1 text-xs leading-[1.4] text-muted-foreground">L+10 net sales, USD m, when that driver is at its downside or upside value.</p>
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
