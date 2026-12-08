import { Suspense } from "react";
import { FORECASTS } from "@/lib/forecast-data";
import { ModelDataBoundary } from "@/components/forecast/model-data-boundary";
import { ResultsAll } from "@/components/fx/results/result-step";

export function generateStaticParams() {
  return [...FORECASTS.map((f) => ({ id: f.id })), { id: "new" }];
}

async function ResultContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <ModelDataBoundary forecastId={id}>
      <ResultsAll id={id} />
    </ModelDataBoundary>
  );
}

export default function ResultsIndex(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Loading results…</p>}>
      <ResultContent {...props} />
    </Suspense>
  );
}
