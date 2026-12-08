import { Suspense } from "react";
import { notFound } from "next/navigation";
import { FORECASTS } from "@/lib/forecast-data";
import { FORECAST_STEPS } from "@/lib/steps";
import { ScopeScreen } from "@/components/fx/screens/scope";
import { VolumeSkuSegmentationScreen } from "@/components/fx/screens/volume-sku-segmentation";
import { AssignCoOwnersScreen } from "@/components/fx/screens/assign-co-owners";
import { MarketEstimationScreen } from "@/components/fx/screens/market-estimation";
import { MarketEventsScreen } from "@/components/fx/screens/market-events";
import { LaunchDetailsScreen } from "@/components/fx/screens/launch-details";
import { DemandScreen, RevenueScreen } from "@/components/fx/screens/demand-revenue";

const SCREENS: Record<string, React.ComponentType<{ id: string }>> = {
  scope: ScopeScreen,
  "volume-sku-segmentation": VolumeSkuSegmentationScreen,
  "assign-co-owners": AssignCoOwnersScreen,
  "market-estimation": MarketEstimationScreen,
  "market-events": MarketEventsScreen,
  "launch-details": LaunchDetailsScreen,
  demand: DemandScreen,
  revenue: RevenueScreen,
};

export function generateStaticParams() {
  return [...FORECASTS.map((f) => f.id), "new"].flatMap((id) => FORECAST_STEPS.map((s) => ({ id, step: s.slug })));
}

type StepPageProps = { params: Promise<{ id: string; step: string }> };

async function StepContent({ params }: StepPageProps) {
  const { id, step } = await params;
  const Screen = SCREENS[step];
  if (!Screen) notFound();
  return <Screen id={id} />;
}

export default function StepPage(props: StepPageProps) {
  return (
    <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Loading step…</p>}>
      <StepContent {...props} />
    </Suspense>
  );
}
