"use client";

import { WorkspacePage } from "../chrome";
import { Callout } from "../ui";
import { LIFECYCLE_FIELDS } from "@/lib/setup-fields";
import { ScopeFields } from "./scope";

/** Same fields, defaults and edit store as the Launch & Lifecycle setup page. One set for the forecast (not per selling unit). */
export function LaunchDetailsScreen({ id }: { id: string }) {
  return (
    <WorkspacePage id={id} slug="launch-details">
      <section aria-labelledby="ld-title" className="flex min-w-0 flex-col gap-6 rounded-fx-xl border border-line-200 bg-white p-4 shadow-fx-sm">
        <h2 id="ld-title" className="text-sm leading-5 font-bold text-ink-900">Launch Details</h2>
        <ScopeFields fields={LIFECYCLE_FIELDS} step="launch-details" />
        <Callout icon="callout-rocket" title="About Launch & Lifecycle Configuration">
          Configure exclusivity loss milestones, generic entry wave position, and the development and IP probabilities of success for each IP-date scenario to calibrate market uptake velocity.
        </Callout>
      </section>
    </WorkspacePage>
  );
}
