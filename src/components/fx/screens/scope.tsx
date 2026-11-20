"use client";

import { Callout } from "../ui";
import { useState } from "react";
import { DateInput, Field, MultiSelect, SelectInput, TextInput, VerifiedInput } from "../form";
import { SetupPage } from "../chrome";

type FieldDef = {
  id: string;
  label: string;
  source: "User Input" | "Sanity";
  optional?: boolean;
} & (
  | { kind: "select"; options: string[] }
  | { kind: "multiselect"; options: string[]; selected: string[] }
  | { kind: "bulkup" }
  | { kind: "text"; value: string }
  | { kind: "verified"; value: string }
  | { kind: "date"; value: string }
);

import { THERAPY_AREAS } from "@/lib/setup-config";

const NONE = "None";
// Regions; placeholder list until the real one is confirmed.
const BULKUP_REGIONS = [NONE, "Rest of Europe (ROE)", "Europe", "North America", "Latin America", "Asia Pacific", "Middle East & Africa"];
const ANCHOR_REGIONS = ["EU5", "US", "Canada", "Japan"];

/** Optional. Picking a bulk-up region adds three more fields to the same grid. */
function BulkUp({ f }: { f: FieldDef }) {
  const [region, setRegion] = useState(NONE);
  return (
    <>
      <Field id={`f-${f.id}`} label={f.label} source={f.source} required={false}>
        <SelectInput id={`f-${f.id}`} name={f.id} options={BULKUP_REGIONS} value={region} onChange={(e) => setRegion(e.target.value)} />
      </Field>
      {region !== NONE && (
        <>
          <Field id="f-anchor-market" label="Anchor Market" source="User Input"><MultiSelect id="f-anchor-market" name="anchor-market" options={ANCHOR_REGIONS} defaultValue={["EU5"]} /></Field>
          <Field id="f-bulkup-parameter" label="Bulk-up Parameter" source="User Input"><SelectInput id="f-bulkup-parameter" name="bulkup-parameter" options={["Volume", "Price"]} /></Field>
          <Field id="f-l0-year" label="L0 Year (Sandoz Launch Year)" source="User Input"><TextInput id="f-l0-year" name="l0-year" type="number" defaultValue="2027" required /></Field>
        </>
      )}
    </>
  );
}

const FIELDS: FieldDef[] = [
  { id: "cco-platform", label: "CCO Platform", source: "User Input", kind: "select", options: ["Gx", "AI", "Bio", "GLP-1"] },
  { id: "project-id", label: "Project ID", source: "Sanity", kind: "verified", value: "SANITY-2026-CA01", optional: true },
  { id: "product-source", label: "Product Source", source: "Sanity", kind: "select", options: ["In-house Product", "BD Product"], optional: true },
  { id: "molecule", label: "Molecule / Product", source: "Sanity", kind: "text", value: "Semaglutide" },
  { id: "dosage-form", label: "Dosage Form", source: "Sanity", kind: "select", options: ["Pre-filled pen", "Pre-filled syringe", "Vial", "Tablet", "Capsule"] },
  { id: "strength", label: "Strength", source: "Sanity", kind: "select", options: ["0.25 mg", "0.5 mg", "1 mg"] },
  { id: "geography", label: "Geography", source: "Sanity", kind: "multiselect", options: ["Canada", "United States", "United Kingdom", "Germany", "France"], selected: ["Canada"] },
  { id: "bulk-up", label: "Bulk-up", source: "User Input", kind: "bulkup", optional: true },
  { id: "granularity", label: "Forecast Granularity", source: "User Input", kind: "select", options: ["Monthly", "Quarterly", "Annual"] },
  { id: "start-date", label: "Forecast Start Date", source: "User Input", kind: "date", value: "2026-01-01" },
  { id: "horizon", label: "Forecast Horizon", source: "User Input", kind: "select", options: ["L+3", "L+5", "L+7", "L+10"] },
  { id: "level", label: "Forecast Level", source: "User Input", kind: "select", options: ["Market", "Product", "SKU"] },
  { id: "scenario", label: "Scenario", source: "Sanity", kind: "select", options: ["Base", "Low", "High"] },
  { id: "indication", label: "Indication", source: "Sanity", kind: "text", value: "Type 2 Diabetes" },
  { id: "therapy-area", label: "Therapy Area", source: "Sanity", kind: "select", options: THERAPY_AREAS },
  { id: "atc-code", label: "ATC Code", source: "Sanity", kind: "select", options: ["ATC1", "ATC2", "ATC3", "NA"] },
  { id: "nfc-code", label: "NFC Code", source: "Sanity", kind: "select", options: ["NFC1", "NFC2", "NFC3", "NA"] },
  { id: "volume-definition", label: "Volume Definition", source: "Sanity", kind: "select", options: ["SU", "Units"] },
];

/** Select defaults that aren't the first option. */
const SELECTED: Record<string, string> = { horizon: "L+10" };

export function ScopeFields({ fields }: { fields: FieldDef[] }) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {fields.map((f) => f.kind === "bulkup" ? <BulkUp key={f.id} f={f} /> : (
        <Field key={f.id} id={`f-${f.id}`} label={f.label} source={f.source} required={!f.optional}>
          {f.kind === "multiselect" && <MultiSelect id={`f-${f.id}`} name={f.id} options={f.options} defaultValue={f.selected} />}
          {f.kind === "select" &&<SelectInput id={`f-${f.id}`} name={f.id} options={f.options} defaultValue={SELECTED[f.id] ?? f.options[0]} required={!f.optional} />}
          {f.kind === "text" && <TextInput id={`f-${f.id}`} name={f.id} defaultValue={f.value} required />}
          {f.kind === "verified" && <VerifiedInput id={`f-${f.id}`} name={f.id} defaultValue={f.value} />}
          {f.kind === "date" && <DateInput id={`f-${f.id}`} name={f.id} defaultValue={f.value} required />}
        </Field>
      ))}
    </div>
  );
}

export type { FieldDef };
export { FIELDS as SCOPE_FIELDS };

export function ScopeScreen({ id }: { id: string }) {
  return (
    <SetupPage
      id={id}
      slug="scope"
      title="Scope Configuration"
      subtitle="Define the primary parameters, level of granularity, and volume definitions for your forecast."
    >
      <ScopeFields fields={FIELDS} />
      <Callout icon="callout-info" title="About Scope Configuration">
        Define foundational scope dimensions, forecasting boundaries, anatomical classifications, and volumetric base metrics for the target life cycle model. These baseline parameters dictate algorithmic engine selection in subsequent configuration steps.
      </Callout>
    </SetupPage>
  );
}
