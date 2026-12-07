import { Suspense } from "react";
import { notFound } from "next/navigation";
import { FORECASTS } from "@/lib/forecast-data";
import { FORECAST_STEPS, type StepSlug } from "@/lib/steps";
import { ModelDataBoundary } from "@/components/forecast/model-data-boundary";
import { ResultStepScreen } from "@/components/fx/results/result-step";

export function generateStaticParams() {
  return [...FORECASTS.map((f) => f.id), "new"].flatMap((id) => FORECAST_STEPS.map((s) => ({ id, step: s.slug })));
}

type ResultPageProps = { params: Promise<{ id: string; step: string }> };

async function ResultContent({ params }: ResultPageProps) {
  const { id, step } = await params;
  const slug = FORECAST_STEPS.find((s) => s.slug === step)?.slug;
  if (!slug) notFound();
  return (
    <ModelDataBoundary forecastId={id}>
      <ResultStepScreen id={id} slug={slug satisfies StepSlug} />
    </ModelDataBoundary>
  );
}

export default function ResultPage(props: ResultPageProps) {
  return (
    <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Loading results…</p>}>
      <ResultContent {...props} />
    </Suspense>
  );
}
