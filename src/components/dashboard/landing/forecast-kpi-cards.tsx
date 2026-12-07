import { ClipboardCheck, Clock3, FileStack, RotateCcw, Send } from "lucide-react";
import { StatTile, type StatAccent } from "@/components/persona/stat-tile";
import type { LandingKpi } from "@/lib/landing-config";

const ICONS = [FileStack, Clock3, Send, ClipboardCheck, RotateCcw] as const;

export function ForecastKpiCards({ kpis }: { kpis: LandingKpi[] }) {
  return (
    <section aria-label="Forecast summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {kpis.map((kpi, index) => {
        const Icon = ICONS[index % ICONS.length];
        return (
          <StatTile
            key={kpi.id}
            icon={Icon}
            accent={kpi.tone as StatAccent}
            label={kpi.label}
            value={kpi.value}
            note={kpi.note}
            valueClassName="text-2xl"
          />
        );
      })}
    </section>
  );
}
