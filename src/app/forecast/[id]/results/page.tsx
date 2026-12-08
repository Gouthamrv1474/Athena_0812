import { redirect } from "next/navigation";
import { FORECASTS } from "@/lib/forecast-data";
import { WORKSPACE_STEPS, resultHref } from "@/lib/steps";

export function generateStaticParams() {
  return [...FORECASTS.map((f) => ({ id: f.id })), { id: "new" }];
}

export default async function ResultsIndex({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(resultHref(id, WORKSPACE_STEPS[0].slug));
}
