import { PIPELINE_STAGES } from "@/lib/forecast-data";
import { cn } from "@/lib/utils";

/** Five-segment progress bar: how far a forecast has got through the flow. */
export function StageMeter({ current }: { current: string }) {
  const idx = PIPELINE_STAGES.findIndex((s) => s.slug === current);
  return (
    <div className="min-w-[140px]">
      <div className="flex gap-1" role="img" aria-label={`Step ${idx + 1} of ${PIPELINE_STAGES.length}: ${PIPELINE_STAGES[idx]?.label}`}>
        {PIPELINE_STAGES.map((s, i) => (
          <span
            key={s.slug}
            className={cn(
              "h-1.5 flex-1 rounded-full",
              i < idx ? "bg-navy-500" : i === idx ? "bg-gold-500" : "bg-navy-100",
            )}
          />
        ))}
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">{PIPELINE_STAGES[idx]?.label}</p>
    </div>
  );
}
