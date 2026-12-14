"use client";

import { ResultsPage } from "../chrome";
import { WORKSPACE_STEPS } from "@/lib/steps";
import { MarketEstimationScreen } from "../screens/market-estimation";
import { MarketEventsScreen } from "../screens/market-events";
import { LaunchDetailsScreen } from "../screens/launch-details";
import { DemandScreen, RevenueScreen } from "../screens/demand-revenue";

const SCREENS = {
  "market-estimation": MarketEstimationScreen,
  "market-events": MarketEventsScreen,
  "launch-details": LaunchDetailsScreen,
  demand: DemandScreen,
  revenue: RevenueScreen,
};

/** Market Estimation to Revenue Estimation: the Input screens themselves, read-only (ReadOnlyContext), one page, country tabs in ResultsPage. */
export function ResultsAll({ id }: { id: string }) {
  return (
    <ResultsPage id={id}>
      {WORKSPACE_STEPS.map((s) => {
        const Screen = SCREENS[s.slug];
        return <section key={s.slug} id={s.slug} className="scroll-mt-20"><Screen id={id} /></section>;
      })}
    </ResultsPage>
  );
}
