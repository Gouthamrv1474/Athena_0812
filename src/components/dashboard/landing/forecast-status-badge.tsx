import { STATUS_LABEL, type InboxStatus } from "@/lib/landing-config";
import { cn } from "@/lib/utils";

const STATUS_CLASS: Record<InboxStatus, string> = {
  requested: "bg-gold-100 text-gold-800",
  "in-review": "bg-gold-50 text-gold-800 ring-1 ring-gold-200",
  assigned: "bg-navy-50 text-navy-700",
  generating: "bg-navy-50 text-navy-700",
  draft: "bg-muted text-navy-700",
  ready: "bg-gold-100 text-gold-800",
  returned: "bg-gold-50 text-gold-800 ring-1 ring-gold-300",
  "pending-validation": "bg-gold-100 text-gold-800",
  challenged: "bg-gold-50 text-gold-800 ring-1 ring-gold-300",
  feedback: "bg-navy-50 text-navy-700",
  validated: "bg-navy-50 text-navy-800 ring-1 ring-navy-200",
  approved: "bg-success-bg text-success-700 ring-1 ring-success-border",
  rejected: "bg-danger-bg text-danger-text ring-1 ring-danger-border",
};

export function ForecastStatusBadge({ status }: { status: InboxStatus }) {
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap", STATUS_CLASS[status])}>
      {STATUS_LABEL[status]}
    </span>
  );
}
