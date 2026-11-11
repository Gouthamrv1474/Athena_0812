import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { StatusBadge } from "@/components/forecast/status-badge";
import { Stepper, StepFooter } from "@/components/forecast/stepper";
import { FORECASTS, getForecast } from "@/lib/forecast-data";
import { ModelDataBoundary } from "@/components/forecast/model-data-boundary";

export function generateStaticParams() {
  return [...FORECASTS.map((f) => ({ id: f.id })), { id: "new" }];
}

export default async function ForecastLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const forecast = getForecast(id);
  const title = forecast?.product ?? "New forecast";

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-muted-foreground">
            <Link href="/" className="hover:text-navy-500">Dashboard</Link>
            <ChevronRight className="size-3" />
            <span>Forecasts</span>
            <ChevronRight className="size-3" />
            <span className="text-foreground">{title}</span>
          </nav>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-navy-800">{title}</h1>
            {forecast ? <StatusBadge status={forecast.status} /> : <StatusBadge status="Draft" />}
          </div>
          {forecast && (
            <p className="mt-1 text-sm text-muted-foreground">
              {forecast.therapyArea} · {forecast.indication} · {forecast.category} · Q4 2026 cycle
            </p>
          )}
        </div>
        <Stepper />
        <ModelDataBoundary forecastId={id}>{children}</ModelDataBoundary>
        <StepFooter />
      </div>
    </AppShell>
  );
}
