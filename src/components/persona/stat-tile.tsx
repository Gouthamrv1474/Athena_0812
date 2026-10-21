import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const ACCENTS = {
  navy: { border: "border-l-navy-600", iconBg: "bg-navy-100", iconText: "text-navy-800", note: "text-navy-700" },
  gold: { border: "border-l-gold-500", iconBg: "bg-gold-100", iconText: "text-gold-800", note: "text-gold-800" },
  emerald: { border: "border-l-emerald-600", iconBg: "bg-emerald-100", iconText: "text-emerald-800", note: "text-emerald-700" },
  amber: { border: "border-l-amber-500", iconBg: "bg-amber-100", iconText: "text-amber-900", note: "text-amber-800" },
  red: { border: "border-l-red-500", iconBg: "bg-red-100", iconText: "text-red-700", note: "text-red-700" },
  indigo: { border: "border-l-indigo-600", iconBg: "bg-indigo-100", iconText: "text-indigo-800", note: "text-indigo-700" },
  purple: { border: "border-l-purple-600", iconBg: "bg-purple-100", iconText: "text-purple-900", note: "text-purple-700" },
  cyan: { border: "border-l-cyan-600", iconBg: "bg-cyan-100", iconText: "text-cyan-800", note: "text-cyan-800" },
} as const;

export type StatAccent = keyof typeof ACCENTS;

export function StatTile({
  icon: Icon,
  label,
  value,
  note,
  accent = "navy",
  valueClassName,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  note: string;
  accent?: StatAccent;
  valueClassName?: string;
}) {
  const a = ACCENTS[accent];
  return (
    <Card className={cn("border-l-4 border-border/80 bg-card py-4 shadow-xs transition-shadow hover:shadow-sm", a.border)}>
      <CardContent className="flex items-start justify-between gap-3 px-5">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className={cn("tabular mt-1.5 text-3xl font-bold tracking-tight text-navy-900", valueClassName)}>{value}</p>
          <p className={cn("mt-1 text-xs font-medium leading-snug", a.note)}>{note}</p>
        </div>
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", a.iconBg, a.iconText)}>
          <Icon className="size-4.5" />
        </span>
      </CardContent>
    </Card>
  );
}
