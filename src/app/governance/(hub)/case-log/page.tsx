import { CaseLogTable } from "@/components/governance/case-log-table";

export default function CaseLogPage() {
  return (
    <div className="space-y-4">
      <p className="max-w-3xl text-sm text-muted-foreground">
        Before L-3, Region Assumption Input / Editor is used only when Global asks for region input, criteria based (steps I8 and B4a). Each request is logged here. Requests are raised from a forecast&apos;s journey page by the Forecast Owner; the Region Assumption Input / Editor responds.
      </p>
      <CaseLogTable />
    </div>
  );
}
