"use client";

import * as React from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type NoticeTone = "error" | "warning" | "info" | "success";

const TONES: Record<NoticeTone, { box: string; icon: React.ElementType; label: string }> = {
  error: { box: "border-red-200 bg-red-50 text-red-900", icon: AlertCircle, label: "Error" },
  warning: { box: "border-amber-300 bg-amber-50 text-amber-900", icon: AlertTriangle, label: "Warning" },
  info: { box: "border-navy-200 bg-navy-50 text-navy-900", icon: Info, label: "Note" },
  success: { box: "border-emerald-200 bg-emerald-50 text-emerald-900", icon: CheckCircle2, label: "Done" },
};

/**
 * One message pattern for the whole app. Say what happened, then what to do (`title` and `children`), and offer the
 * next step as `action`. Colour is never the only cue: every tone has its own icon and a hidden label for screen readers.
 * Errors are announced at once (`role="alert"`); everything else is announced politely (`role="status"`).
 */
export function Notice({
  tone = "info",
  title,
  children,
  action,
  onDismiss,
  className,
}: {
  tone?: NoticeTone;
  title: React.ReactNode;
  children?: React.ReactNode;
  action?: React.ReactNode;
  onDismiss?: () => void;
  className?: string;
}) {
  const t = TONES[tone];
  const Icon = t.icon;
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex items-start gap-3 rounded-lg border px-4 py-3 text-sm", t.box, className)}>
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-semibold">
          <span className="sr-only">{t.label}: </span>
          {title}
        </p>
        {children && <div className="text-[13px] leading-snug opacity-90">{children}</div>}
        {action && <div className="flex flex-wrap gap-2 pt-1">{action}</div>}
      </div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} aria-label="Dismiss this message" className="-m-1 rounded p-1 hover:bg-black/5 focus-visible:outline-2">
          <X aria-hidden="true" className="size-4" />
        </button>
      )}
    </div>
  );
}
