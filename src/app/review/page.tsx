import { AppShell } from "@/components/layout/app-shell";
import { ReviewPage as ReviewView } from "@/components/review/review-page";
import { Suspense } from "react";

type Props = { searchParams: Promise<{ forecast?: string; version?: string }> };

async function ReviewContent({ searchParams }: Props) {
  const { forecast, version } = await searchParams;
  return <ReviewView key={`${forecast ?? "queue"}:${version ?? "latest"}`} initialForecastId={forecast} initialVersion={version} />;
}

export default function ReviewPage(props: Props) {
  return <AppShell><Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Loading forecast review…</p>}><ReviewContent {...props} /></Suspense></AppShell>;
}
