"use client";

import { usePathname } from "next/navigation";
import { Section } from "./section";
import { getForecast } from "@/lib/forecast-data";

export function ModelDataBoundary({ forecastId, children }: { forecastId: string; children: React.ReactNode }) {
  const pathname = usePathname();
  if (forecastId === "sdz-ustekinumab" || pathname.endsWith("/configuration")) return children;
  const product = getForecast(forecastId)?.product ?? "this forecast";
  return <Section title="Model data not loaded" description={`No saved input/output dataset is connected for ${product} on this step.`}>
    <p className="text-sm text-muted-foreground">Product information is available under Configuration. Load this product&apos;s model dataset to view its assumptions and outcomes. Ustekinumab&apos;s example values are not used for this product.</p>
  </Section>;
}
