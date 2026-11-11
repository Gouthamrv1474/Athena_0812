import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, Download, Plus } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { PortfolioChart } from "@/components/dashboard/portfolio-chart";
import { StageMeter } from "@/components/dashboard/stage-meter";
import { StatusBadge } from "@/components/forecast/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ACTIVITY, CYCLE, FORECASTS } from "@/lib/forecast-data";
import { cn } from "@/lib/utils";

const KPIS = [
  { label: "2031 net sales (base)", value: `$${(FORECASTS.reduce((total, item) => total + item.netSales2031, 0) / 1000).toFixed(3)}bn`, delta: `Total across ${FORECASTS.length} portfolio forecasts`, good: null },
  { label: "Portfolio forecasts", value: String(FORECASTS.length), delta: `${FORECASTS.filter((item) => item.status === "Draft").length} in draft, ${FORECASTS.filter((item) => item.status === "In review").length} in review`, good: null },
  { label: "Avg. peak share", value: `${(FORECASTS.reduce((total, item) => total + item.peakShare, 0) / FORECASTS.length).toFixed(1)}%`, delta: `Across ${FORECASTS.length} products`, good: null },
  { label: "Portfolio forecasts in review", value: String(FORECASTS.filter((item) => item.status === "In review").length), delta: "Portfolio cycle status; local iterations are tracked in Review", good: null },
];

export default function Dashboard() {
  return (
    <AppShell>
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-gold-700">{CYCLE.owner}</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-navy-800">Forecast portfolio</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Sandoz net sales and volume forecasts for the {CYCLE.name}.
            </p>
          </div>
          <div className="flex gap-2">
            <button className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
              <Download /> Export
            </button>
            <Link href="/forecast/new/configuration" className={cn(buttonVariants({ size: "lg" }), "bg-gold-500 text-navy-900 hover:bg-gold-400")}>
              <Plus /> New forecast
            </Link>
          </div>
        </div>

        <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {KPIS.map((k) => (
            <Card key={k.label} className="gap-1 py-5">
              <CardContent className="px-5">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{k.label}</p>
                <p className="tabular mt-2 text-3xl font-semibold tracking-tight text-navy-800">{k.value}</p>
                <p className={cn("mt-1 text-xs", k.good ? "text-navy-400" : k.good === false ? "text-gold-700" : "text-muted-foreground")}>
                  {k.delta}
                </p>
              </CardContent>
            </Card>
          ))}
        </section>

        <section className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Portfolio net sales by category</CardTitle>
              <CardDescription>Base-case scenario, USD millions, 2026–2031</CardDescription>
            </CardHeader>
            <CardContent>
              <PortfolioChart />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{CYCLE.name}</CardTitle>
              <CardDescription>
                {CYCLE.start} – {CYCLE.end} · {CYCLE.daysLeft} days remaining
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <div className="mb-2 flex justify-between text-xs text-muted-foreground">
                  <span>Cycle progress</span>
                  <span className="tabular font-medium text-foreground">{CYCLE.pct}%</span>
                </div>
                <Progress value={CYCLE.pct} />
              </div>
              <ol className="relative space-y-4 border-l border-navy-100 pl-5">
                {CYCLE.milestones.map((m) => (
                  <li key={m.label} className="relative">
                    <span className="absolute -left-[25px] top-0.5 flex size-3 items-center justify-center rounded-full border-2 border-navy-200 bg-card" />
                    <p className="text-sm font-medium text-navy-800">{m.label}</p>
                    <p className="text-xs text-muted-foreground">{m.date}</p>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </section>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Forecasts</CardTitle>
              <CardDescription>Where each product sits in the forecasting flow</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-6">Product</TableHead>
                  <TableHead>Therapy area</TableHead>
                  <TableHead>Launch</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">2031 net sales</TableHead>
                  <TableHead className="pr-6 text-right"><span className="sr-only">Open</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {FORECASTS.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell className="pl-6">
                      <Link href={`/forecast/${f.id}/${f.currentStep}`} className="font-medium text-navy-800 hover:underline">
                        {f.product}
                      </Link>
                      <p className="text-xs text-muted-foreground">{f.category} · {f.geography}</p>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm">{f.therapyArea}</p>
                      <p className="text-xs text-muted-foreground">{f.indication}</p>
                    </TableCell>
                    <TableCell className="text-sm">{f.launch}</TableCell>
                    <TableCell><StageMeter current={f.currentStep} /></TableCell>
                    <TableCell><StatusBadge status={f.status} /></TableCell>
                    <TableCell className="tabular text-right font-medium">${f.netSales2031}m</TableCell>
                    <TableCell className="pr-6 text-right">
                      <Link
                        href={`/forecast/${f.id}/${f.currentStep}`}
                        aria-label={`Open ${f.product}`}
                        className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-navy-500"
                      >
                        <ArrowRight className="size-4" />
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <section className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Recent activity</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="divide-y">
                {ACTIVITY.map((a) => (
                  <li key={a.target + a.when} className="flex items-center gap-3 py-3 text-sm first:pt-0 last:pb-0">
                    <CheckCircle2 className="size-4 shrink-0 text-navy-300" />
                    <p className="min-w-0 flex-1">
                      <span className="font-medium text-navy-800">{a.who}</span>{" "}
                      <span className="text-muted-foreground">{a.what}</span>{" "}
                      <span className="font-medium text-navy-800">{a.target}</span>
                    </p>
                    <span className="shrink-0 text-xs text-muted-foreground">{a.when}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card className="bg-navy-800 text-white ring-0">
            <CardHeader>
              <CardTitle className="text-white">Continue where you left off</CardTitle>
              <CardDescription className="text-navy-200">SDZ-Ustekinumab is in review.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm leading-relaxed text-navy-100">
                Walk the full flow from configuration through market estimation, penetration and gross-to-net to outputs.
              </p>
              <Link
                href="/forecast/sdz-ustekinumab/configuration"
                className={cn(buttonVariants({ size: "lg" }), "w-full bg-gold-500 text-navy-900 hover:bg-gold-400")}
              >
                Open forecast <ArrowUpRight />
              </Link>
            </CardContent>
          </Card>
        </section>
      </div>
    </AppShell>
  );
}
