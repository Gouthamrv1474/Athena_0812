import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ForecastStatus } from "@/lib/forecast-data";

const STYLES: Record<ForecastStatus, string> = {
  Draft: "bg-muted text-muted-foreground",
  "In review": "bg-gold-100 text-gold-800",
  Approved: "bg-navy-100 text-navy-600",
  Locked: "bg-navy-500 text-white",
};

export function StatusBadge({ status }: { status: ForecastStatus }) {
  return (
    <Badge variant="outline" className={cn("border-transparent font-medium", STYLES[status])}>
      {status}
    </Badge>
  );
}
