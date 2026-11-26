import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { OutputsStep, type OutputsTab } from "@/components/forecast/outputs-step";
import { ModelDataBoundary } from "@/components/forecast/model-data-boundary";
import { StatusBadge } from "@/components/forecast/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { FORECASTS, getForecast } from "@/lib/forecast-data";
import { stepHref } from "@/lib/steps";
import { cn } from "@/lib/utils";

type OutputsPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
};

export function generateStaticParams() {
  return [...FORECASTS.map((f) => ({ id: f.id })), { id: "new" }];
}

const TABS: OutputsTab[] = ["forecast", "scenarios", "simulator", "insights"];
const asTab = (tab?: string): OutputsTab => TABS.find((t) => t === tab) ?? "forecast";

async function OutputsContent({ params, searchParams }: OutputsPageProps) {
  const [{ id }, { tab }] = await Promise.all([params, searchParams]);
  const forecast = getForecast(id);
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
          <Link href="/" className="hover:text-navy-500">Dashboard</Link>
          <ChevronRight className="size-3" />
          <span>Forecasts</span>
          <ChevronRight className="size-3" />
          <span className="text-foreground">{forecast?.product ?? "New forecast"}</span>
        </nav>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-navy-800">{forecast?.product ?? "New forecast"} outputs</h1>
          <StatusBadge status={forecast?.status ?? "Draft"} />
        </div>
        {forecast && (
          <p className="mt-1 text-sm text-muted-foreground">
            {forecast.therapyArea} · {forecast.indication} · {forecast.category} · Q4 2026 cycle
          </p>
        )}
      </div>
      <ModelDataBoundary forecastId={id}>
        <OutputsStep initialTab={asTab(tab)} forecastId={id} />
      </ModelDataBoundary>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <Link href={stepHref(id, "demand-revenue")} className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
          <ArrowLeft /> Back to Demand &amp; Revenue
        </Link>
        <Link
          href={`/review?forecast=${id}&tab=approval#review-approval`}
          className={cn(buttonVariants({ size: "lg" }), "bg-gold-500 text-navy-900 hover:bg-gold-400")}
        >
          Review &amp; submit
        </Link>
      </div>
    </div>
  );
}

export default function OutputsPage(props: OutputsPageProps) {
  return (
    <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Loading forecast outputs…</p>}>
      <OutputsContent {...props} />
    </Suspense>
  );
}
