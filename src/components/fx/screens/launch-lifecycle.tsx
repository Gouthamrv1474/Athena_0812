"use client";

import { Callout } from "../ui";
import { SetupPage } from "../chrome";
import { ScopeFields, type FieldDef } from "./scope";

const FIELDS: FieldDef[] = [
  { id: "product-lifecycle", label: "Product Life cycle", source: "SANITY", kind: "select", options: ["Initial", "Before L-3", "After L-3"] },
  { id: "launch-type", label: "Launch Type", source: "SANITY", kind: "select", options: ["First to file", "Shared first to file"] },
  { id: "loe-date", label: "LoE Date (Loss of Exclusivity)", source: "SANITY", kind: "date", value: "2026-11-15" },
  { id: "sandoz-launch-date", label: "Sandoz Launch Date", source: "SANITY", kind: "date", value: "2027-01-01" },
  { id: "ooe", label: "OoE (Order of Entry)", source: "SANITY", kind: "select", options: ["1st", "2nd", "3rd", "4th+"] },
  { id: "competition", label: "Competition (Number of Competitors)", source: "SANITY", kind: "select", options: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10+"] },
  { id: "development-pos", label: "Development PoS (%)", source: "SANITY", kind: "text", value: "85%" },
  { id: "ip-pos", label: "IP PoS (%)", source: "SANITY", kind: "text", value: "70%" },
];

export function LaunchLifecycleScreen({ id }: { id: string }) {
  return (
    <SetupPage
      id={id}
      slug="launch-lifecycle"
      title="Launch & Lifecycle Configuration"
      subtitle="Provide lifecycle stage, launch timelines, competition metrics, and probability of success parameters."
    >
      <ScopeFields fields={FIELDS} step="launch-lifecycle" />
      <Callout icon="callout-rocket" title="About Launch & Lifecycle Configuration">
        Configure exclusivity loss milestones, generic entry wave position, and technical &amp; intellectual property probabilities of success to calibrate market uptake velocity.
      </Callout>
    </SetupPage>
  );
}
