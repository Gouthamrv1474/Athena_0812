import { notFound } from "next/navigation";
import { FORECASTS } from "@/lib/forecast-data";
import { FORECAST_STEPS } from "@/lib/steps";
import { ScopeScreen } from "@/components/fx/screens/scope";
import { LaunchLifecycleScreen } from "@/components/fx/screens/launch-lifecycle";
import { SkuPackScreen } from "@/components/fx/screens/sku-pack";
import { MarketChannelScreen } from "@/components/fx/screens/market-channel";
import { MarketEstimationScreen } from "@/components/fx/screens/market-estimation";
import { MarketEventsScreen } from "@/components/fx/screens/market-events";
import { MarketSegmentationScreen } from "@/components/fx/screens/market-segmentation";
import { LaunchDetailsScreen } from "@/components/fx/screens/launch-details";
import { DemandRevenueScreen } from "@/components/fx/screens/demand-revenue";

const SCREENS: Record<string, React.ComponentType<{ id: string }>> = {
  scope: ScopeScreen,
  "launch-lifecycle": LaunchLifecycleScreen,
  "sku-pack": SkuPackScreen,
  "market-channel": MarketChannelScreen,
  "market-estimation": MarketEstimationScreen,
  "market-events": MarketEventsScreen,
  "market-segmentation": MarketSegmentationScreen,
  "launch-details": LaunchDetailsScreen,
  "demand-revenue": DemandRevenueScreen,
};

export function generateStaticParams() {
  return [...FORECASTS.map((f) => f.id), "new"].flatMap((id) => FORECAST_STEPS.map((s) => ({ id, step: s.slug })));
}

export default async function StepPage({ params }: { params: Promise<{ id: string; step: string }> }) {
  const { id, step } = await params;
  const Screen = SCREENS[step];
  if (!Screen) notFound();
  return <Screen id={id} />;
}
