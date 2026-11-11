import { AppShell } from "@/components/layout/app-shell";
import { ReviewerWorkspace } from "@/components/review/reviewer-workspace";
import { Suspense } from "react";

type Props = { searchParams: Promise<{ forecast?: string; version?: string }> };

async function ReviewContent({ searchParams }: Props) {
  const { forecast, version } = await searchParams;
  return <ReviewerWorkspace key={`${forecast ?? "queue"}:${version ?? "latest"}`} initialForecastId={forecast} initialVersion={version} />;
}

export default function ReviewPage(props: Props) {
  return <AppShell><Suspense fallback={<p className="text-sm text-muted-foreground">Loading forecast review…</p>}><ReviewContent {...props} /></Suspense></AppShell>;
}
