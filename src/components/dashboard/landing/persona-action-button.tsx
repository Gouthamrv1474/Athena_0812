"use client";

import { Download, Plus } from "lucide-react";
import { canPerform, landingAction, type LandingActionId, type LandingPersonaId } from "@/lib/landing-config";
import { cn } from "@/lib/utils";

const TONE = {
  gold: "bg-gold-500 text-navy-900 hover:bg-gold-400",
  navy: "bg-navy-800 text-white hover:bg-navy-700",
  outline: "border border-navy-200 bg-card text-navy-800 hover:bg-navy-50",
};

export function PersonaActionButton({
  persona,
  action,
  onAction,
  size = "row",
}: {
  persona: LandingPersonaId;
  action: LandingActionId;
  onAction: (action: LandingActionId) => void;
  size?: "row" | "header";
}) {
  if (!canPerform(persona, action)) return null;
  const spec = landingAction(action);
  return (
    <button
      type="button"
      onClick={() => onAction(action)}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold whitespace-nowrap",
        size === "header" ? "h-9 px-3.5 text-sm" : "h-8 px-3 text-xs",
        TONE[spec.tone],
      )}
    >
      {action === "create-forecast" ? <Plus className="size-4" /> : null}
      {action === "export" ? <Download className="size-4" /> : null}
      {spec.label}
    </button>
  );
}
