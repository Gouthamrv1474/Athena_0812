import { Journey } from "@/components/governance/journey";
import { FORECASTS } from "@/lib/forecast-data";

// Opt segment out of Next.js Cache Components instant shell validation
export const instant = false;

export function generateStaticParams() {
  return FORECASTS.map((f) => ({ id: f.id }));
}

export default async function GovernanceJourneyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Journey forecastId={id} />;
}
