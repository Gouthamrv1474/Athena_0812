import Link from "next/link";
import { ArrowUpRight, Layers } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const FORECAST = "/forecast/sdz-ustekinumab";

const WAYS: { dimension: string; levels: string; what: string; links: { label: string; href: string }[] }[] = [
  {
    dimension: "Time",
    levels: "Annual, then Quarterly, then Monthly",
    what: "Each input sheet opens with one column per year. Open a year to see its quarters and a quarter to see its months. Every summary is calculated from its months, so closing a year never loses an edit, and a figure typed into a summary is spread over its months.",
    links: [
      { label: "Demand & Revenue", href: `${FORECAST}/demand-revenue` },
      { label: "Market Segmentation", href: `${FORECAST}/market-segmentation` },
      { label: "Market Estimation (choose Epidemiology)", href: `${FORECAST}/market-estimation` },
    ],
  },
  {
    dimension: "Product",
    levels: "Market, then Product, then SKU",
    what: "Forecast Level and Forecast Granularity are chosen once in Forecast Setup. On Market Segmentation and Demand & Revenue the sheets start at market level, and Add SKU Split opens a sheet for each SKU.",
    links: [
      { label: "Forecast Setup", href: `${FORECAST}/scope` },
      { label: "Market Segmentation", href: `${FORECAST}/market-segmentation` },
    ],
  },
  {
    dimension: "Outputs",
    levels: "Summary by year, narrowed by a year range",
    what: "Scenario Comparison shows each KPI by year and lets you narrow the range, and the Forecast Evolution view breaks a scenario's difference down into its drivers.",
    links: [{ label: "Scenario Comparison", href: "/scenario-comparison" }],
  },
];

/** Where the progressive granularity pattern shows up. It is a pattern inside screens, not a screen of its own. */
export function GranularityGuide() {
  return (
    <Card id="progressive-granularity" className="scroll-mt-20 md:col-span-2">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg text-navy-800">
          <Layers className="size-5 text-gold-600" /> Progressive granularity: where you will see it
        </CardTitle>
        <CardDescription>
          Progressive granularity is not a screen of its own. It is a pattern that appears inside the input and output screens:
          start at a summary and open detail only where you need it.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="space-y-4">
          {WAYS.map((w) => (
            <li key={w.dimension} className="rounded-lg border border-navy-100 p-3">
              <p className="text-sm font-semibold text-navy-800">
                {w.dimension}: <span className="font-normal text-muted-foreground">{w.levels}</span>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{w.what}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {w.links.map((l) => (
                  <Link key={l.label} href={l.href} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                    {l.label} <ArrowUpRight />
                  </Link>
                ))}
              </div>
            </li>
          ))}
        </ul>
        <p className="rounded-lg bg-navy-50 p-3 text-sm text-navy-800">
          <span className="font-semibold">Try it:</span> open Demand &amp; Revenue, select ▸ on 2026 and then ▸ on Q1 2026. Edit a
          month, then close the year again. The year changes and your edit is kept. Use the &ldquo;How this sheet works&rdquo; note above
          the table for the rules.
        </p>
      </CardContent>
    </Card>
  );
}
