import { AppShell } from "@/components/layout/app-shell";
import { DemoCards } from "@/components/tour/demo-cards";
import { GranularityGuide } from "@/components/tour/granularity-guide";

export default function DemosPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-6 pb-12">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">Demos</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            Each part of Athena can be shown on its own with a guided walkthrough, or you can open it freely. The end-to-end
            walkthrough follows one forecast through a full cycle.{" "}
            <a href="#progressive-granularity" className="font-medium text-navy-600 underline">Where progressive granularity appears</a>
          </p>
        </div>
        <DemoCards />
        <div className="grid gap-4 md:grid-cols-2">
          <GranularityGuide />
        </div>
      </div>
    </AppShell>
  );
}
