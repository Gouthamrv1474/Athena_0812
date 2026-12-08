"use client";

import { Callout } from "../ui";
import { SetupPage } from "../chrome";
import { LIFECYCLE_FIELDS } from "@/lib/setup-fields";
import { ScopeFields } from "./scope";

export function LaunchLifecycleScreen({ id }: { id: string }) {
  return (
    <SetupPage
      id={id}
      slug="launch-lifecycle"
      title="Launch & Lifecycle Configuration"
      subtitle="Provide lifecycle stage, launch timelines, competition metrics, and probability of success parameters."
    >
      <ScopeFields fields={LIFECYCLE_FIELDS} step="launch-lifecycle" />
      <Callout icon="callout-rocket" title="About Launch & Lifecycle Configuration">
        Configure exclusivity loss milestones, generic entry wave position, and the development and IP probabilities of success for each IP-date scenario to calibrate market uptake velocity.
      </Callout>
    </SetupPage>
  );
}
