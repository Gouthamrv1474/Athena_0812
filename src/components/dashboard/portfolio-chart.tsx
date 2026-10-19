"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { PORTFOLIO_NET_SALES } from "@/lib/forecast-data";

const config = {
  biosimilar: { label: "Biosimilar", color: "var(--color-navy-500)" },
  generic: { label: "Generic", color: "var(--color-gold-500)" },
  glp: { label: "GLP", color: "var(--color-navy-300)" },
  anti: { label: "Anti-infective", color: "var(--color-gold-300)" },
} satisfies ChartConfig;

export function PortfolioChart() {
  return (
    <ChartContainer config={config} className="h-[300px] w-full">
      <BarChart data={PORTFOLIO_NET_SALES} margin={{ left: 0, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="year" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} width={60} tickFormatter={(v) => `$${v}m`} />
        <ChartTooltip content={<ChartTooltipContent />} cursor={{ fill: "var(--color-navy-50)" }} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="biosimilar" stackId="a" fill="var(--color-biosimilar)" />
        <Bar dataKey="generic" stackId="a" fill="var(--color-generic)" />
        <Bar dataKey="glp" stackId="a" fill="var(--color-glp)" />
        <Bar dataKey="anti" stackId="a" fill="var(--color-anti)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}
