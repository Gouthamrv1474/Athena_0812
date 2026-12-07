"use client";

import { PersonaActionButton } from "./persona-action-button";
import type { LandingActionId, LandingPersonaConfig } from "@/lib/landing-config";

export function PersonaPageHeader({
  config,
  onAction,
}: {
  config: LandingPersonaConfig;
  onAction: (action: LandingActionId) => void;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-medium text-gold-700">{config.eyebrow}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-navy-800">{config.title}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{config.description}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {config.headerActions.map((action) => (
          <PersonaActionButton key={action} persona={config.id} action={action} onAction={onAction} size="header" />
        ))}
      </div>
    </div>
  );
}
