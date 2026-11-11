import { Section } from "./section";
import { getForecast } from "@/lib/forecast-data";

/** Outputs only exist for forecasts with a saved model dataset (today: SDZ-Ustekinumab). */
export function ModelDataBoundary({ forecastId, children }: { forecastId: string; children: React.ReactNode }) {
  if (forecastId === "sdz-ustekinumab") return children;
  const product = getForecast(forecastId)?.product ?? "this forecast";
  return (
    <Section title="Model data not loaded" description={`No saved output dataset is connected for ${product}.`}>
      <p className="text-sm text-muted-foreground">
        Load this product&apos;s model dataset to view its outcomes. Ustekinumab&apos;s example values are not used for this product.
      </p>
    </Section>
  );
}
