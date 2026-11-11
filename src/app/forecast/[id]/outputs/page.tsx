import { OutputsStep } from "@/components/forecast/outputs-step";
import { Suspense } from "react";

type OutputsPageProps = {
  searchParams: Promise<{ tab?: string }>;
};

async function OutputsContent({ searchParams }: OutputsPageProps) {
  const { tab } = await searchParams;
  return <OutputsStep initialTab={tab === "scenarios" ? "scenarios" : "forecast"} />;
}

export default function OutputsPage(props: OutputsPageProps) {
  return <Suspense fallback={<p className="text-sm text-muted-foreground">Loading forecast outputs…</p>}><OutputsContent {...props} /></Suspense>;
}
