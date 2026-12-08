"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { getFieldEdit, setFieldEdit } from "@/lib/edit-store";
import { DATA_SOURCES } from "@/lib/forecast-rules";
import { CONTROL, Field } from "./form";

const textarea = cn(CONTROL, "h-20 py-2 leading-5");

/**
 * Methodology, Data source and Rationale: the same three mandatory fields under every assumption.
 * Mandatory through native `required`, so the step's form cannot be submitted (the user cannot move on) until all three are filled.
 * Why they exist: audit, traceability and monitoring how the forecast changes over time. Values go to the edit store (listed on Results);
 * TODO: store them with the version history (review-model) once Create Forecast saves versions.
 * TODO: the chosen data source drives the back-end pull; it is not connected, so `onSourceChange` is only a hook for it.
 */
export function MethodSourceFields({ prefix, step, assumption, methodologies, onSourceChange }: { prefix: string; step: string; assumption: string; methodologies: string[]; onSourceChange?: (source: string) => void }) {
  const get = (k: string) => getFieldEdit(`${prefix}-${k}`)?.value ?? "";
  const [source, setSource] = React.useState(() => get("data-source"));
  const save = (k: string, label: string, value: string) => setFieldEdit({ id: `${prefix}-${k}`, step, label: `${assumption}: ${label}`, value, original: "" });
  const select = (k: string, label: string, options: string[], onValue?: (v: string) => void) => (
    <Field id={`${prefix}-${k}`} label={label}>
      <select id={`${prefix}-${k}`} name={`${prefix}-${k}`} required defaultValue={get(k)} onChange={(e) => { save(k, label, e.target.value); onValue?.(e.target.value); }} className={cn(CONTROL, "appearance-none truncate")}>
        <option value="">Select {label.toLowerCase()}</option>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </Field>
  );
  return (
    <fieldset className="mx-4 grid gap-4 rounded-fx-lg border border-line-200 bg-surface-sunken p-4 md:grid-cols-2">
      <legend className="px-1 text-xs leading-4 font-bold text-ink-900">{assumption}: methodology, data source and rationale</legend>
      {select("methodology", "Methodology", methodologies)}
      {select("data-source", "Data source", DATA_SOURCES, (v) => { setSource(v); onSourceChange?.(v); })}
      <Field id={`${prefix}-rationale`} label="Rationale" className="md:col-span-2">
        <textarea id={`${prefix}-rationale`} name={`${prefix}-rationale`} required defaultValue={get("rationale")} onChange={(e) => save("rationale", "Rationale", e.target.value)} placeholder="Why this methodology and source? Kept for audit and for tracking how the forecast changes." className={textarea} />
      </Field>
      <p className="text-[11px] leading-4 text-ink-500 md:col-span-2">
        {source ? `Data is pulled from ${source} where available. Back-end pull not connected yet.` : "The data source decides where the data is pulled from. IQVIA / MIDAS is one option among several."} All three fields are required to continue.
      </p>
    </fieldset>
  );
}
