"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { getFieldEdit, setFieldEdit } from "@/lib/edit-store";
import { DATA_SOURCES } from "@/lib/forecast-rules";
import { CONTROL, Field } from "./form";

const textarea = cn(CONTROL, "h-20 py-2 leading-5");

/**
 * Methodology, Data source and Rationale: the same three optional fields under every assumption.
 * Why they exist: audit, traceability and monitoring how the forecast changes over time. Values go to the edit store (listed on Results);
 * TODO: store them with the version history (review-model) once Create Forecast saves versions.
 * TODO: the chosen data source drives the back-end pull; it is not connected, so `onSourceChange` is only a hook for it.
 */
export function MethodSourceFields({ prefix, step, assumption, methodologies, fixedMethodology, onSourceChange }: { prefix: string; step: string; assumption: string; methodologies: string[]; fixedMethodology?: string; onSourceChange?: (source: string) => void }) {
  const get = (k: string) => getFieldEdit(`${prefix}-${k}`)?.value ?? "";
  const [source, setSource] = React.useState(() => get("data-source"));
  const [chosen, setChosen] = React.useState<Record<string, string>>(() => ({ methodology: get("methodology"), "data-source": get("data-source") }));
  const save = (k: string, label: string, value: string) => setFieldEdit({ id: `${prefix}-${k}`, step, label: `${assumption}: ${label}`, value, original: "" });
  const select = (k: string, label: string, options: string[], onValue?: (v: string) => void) => (
    <Field id={`${prefix}-${k}`} label={label}>
      <div className="flex w-full flex-col gap-2">
      <select id={`${prefix}-${k}`} name={`${prefix}-${k}`} defaultValue={get(k)} onChange={(e) => { save(k, label, e.target.value); setChosen((c) => ({ ...c, [k]: e.target.value })); onValue?.(e.target.value); }} className={cn(CONTROL, "appearance-none truncate")}>
        <option value="">Select {label.toLowerCase()}</option>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
      {chosen[k] === "Other" && (
        <input type="text" required aria-label={`${label}: other`} name={`${prefix}-${k}-other`} defaultValue={get(`${k}-other`)} onChange={(e) => save(`${k}-other`, `${label} (other)`, e.target.value)} placeholder={`Enter your ${label.toLowerCase()}`} className={CONTROL} />
      )}
      </div>
    </Field>
  );
  // A methodology chosen elsewhere is shown here as is (read-only) and kept in the edit store.
  React.useEffect(() => {
    if (fixedMethodology && get("methodology") !== fixedMethodology) save("methodology", "Methodology", fixedMethodology);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fixedMethodology]);
  return (
    <fieldset className="mx-4 grid gap-4 rounded-fx-lg border border-line-200 bg-surface-sunken p-4 md:grid-cols-2">
      <legend className="px-1 text-xs leading-4 font-bold text-ink-900">{assumption}: methodology, data source and rationale</legend>
      {fixedMethodology
        ? <Field id={`${prefix}-methodology`} label="Methodology"><input id={`${prefix}-methodology`} readOnly value={fixedMethodology} className={cn(CONTROL, "truncate")} /></Field>
        : select("methodology", "Methodology", methodologies.includes("Other") ? methodologies : [...methodologies, "Other"])}
      {select("data-source", "Data source", DATA_SOURCES, (v) => { setSource(v); onSourceChange?.(v); })}
      <Field id={`${prefix}-rationale`} label="Rationale" className="md:col-span-2">
        <textarea id={`${prefix}-rationale`} name={`${prefix}-rationale`} defaultValue={get("rationale")} onChange={(e) => save("rationale", "Rationale", e.target.value)} placeholder="Why this methodology and source? Kept for audit and for tracking how the forecast changes." className={textarea} />
      </Field>
      <p className="text-[11px] leading-4 text-ink-500 md:col-span-2">
        {source ? `Data is pulled from ${source} where available. Back-end pull not connected yet.` : "The data source decides where the data is pulled from. IQVIA / MIDAS is one option among several."} All three fields are optional.
      </p>
    </fieldset>
  );
}
