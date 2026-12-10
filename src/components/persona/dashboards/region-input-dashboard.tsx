import { ClipboardList, Lock, Pencil, UserCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatTile } from "@/components/persona/stat-tile";
import { PERSONA_ACTIONS, PERSONA_KPIS } from "@/lib/persona-data";
import { getForecast } from "@/lib/forecast-data";

const ICONS = [ClipboardList, Pencil, UserCheck, Lock];

export function RegionInputDashboard() {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-3 text-xs text-cyan-900">
        <strong className="font-semibold">Input only, when Global asks.</strong> Region gives targeted input before L-3
        based on criteria still being defined, and has no approval rights. After L-3 the Assumption Reviewer role passes
        from Global to Region.
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {PERSONA_KPIS["region-input"].map((k, i) => (
          <StatTile key={k.label} icon={ICONS[i]} accent="cyan" label={k.label} value={k.value} note={k.note} />
        ))}
      </div>

      <Card className="border-border/80 shadow-xs">
        <CardHeader>
          <CardTitle className="text-base text-navy-900">Input requests</CardTitle>
          <CardDescription>Illustrative requests from Global</CardDescription>
        </CardHeader>
        <CardContent className="divide-y">
          {PERSONA_ACTIONS["region-input"].map((a) => (
            <div key={a.forecastId + a.task} className="py-2.5 text-sm">
              <p className="font-medium text-navy-900">{a.task}</p>
              <p className="text-xs text-muted-foreground">
                {getForecast(a.forecastId)?.product ?? a.forecastId} · due {a.due}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
