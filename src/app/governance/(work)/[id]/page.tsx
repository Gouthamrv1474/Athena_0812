import { Workspace } from "@/components/governance/workspace/workspace";
import { FORECASTS } from "@/lib/forecast-data";

// Opt segment out of Next.js Cache Components instant shell validation
export const instant = false;

export function generateStaticParams() {
  return FORECASTS.map((f) => ({ id: f.id }));
}

export default async function GovernanceWorkspacePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Workspace forecastId={id} />;
}
