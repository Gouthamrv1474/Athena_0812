"use client";

import * as React from "react";
import { Callout } from "../ui";
import { DateInput, Field, MultiSelect, SelectInput, TextInput, VerifiedInput, CONTROL } from "../form";
import { SetupPage } from "../chrome";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { getFieldEdit, setFieldEdit, useFieldValue } from "@/lib/edit-store";
import { DEFAULT_LAUNCH, IP_SCENARIOS, lifecycleStage, validateIpDates, type IpDate } from "@/lib/forecast-rules";
import { INDICATIONS_BY_TA, SCOPE_FIELDS, type FieldDef } from "@/lib/setup-fields";

const STAGES = ["Base", "Up", "Down"];
const STAGE_DEFAULT = ["Up", "Base", "Down"]; // D1 optimistic, D2 expected, D3 delayed

const initial = (f: FieldDef): string => {
  if (f.kind === "multiselect") return f.selected.join(", ");
  if (f.kind === "select") return f.selected ?? f.options[0];
  if (f.kind === "dosage") return "Pre-filled pen 0.25 mg";
  if (f.kind === "codes") return "";
  return f.kind === "readonly" || f.kind === "ipdates" ? "" : f.value;
};

// TODO: D1/D2/D3 come from SANITY when available; these are mock values until the pull is wired.
const IP_DEFAULTS: IpDate[] = [
  { date: "2027-01-01", devPos: "90", ipPos: "85" },
  { date: "2027-07-01", devPos: "85", ipPos: "70" },
  { date: "2028-01-01", devPos: "70", ipPos: "60" },
];

/** One combined input per scenario: date + Development POS + IP POS. Order and range are validated (and block the form). */
function IpDates({ field, onCell }: { field: FieldDef; onCell: (id: string, label: string, value: string, original: string) => void }) {
  const [rows, setRows] = React.useState<IpDate[]>(() => IP_DEFAULTS.map((r, i) => {
    const id = IP_SCENARIOS[i].id;
    return { date: getFieldEdit(`ip-${id}-date`)?.value ?? r.date, devPos: getFieldEdit(`ip-${id}-dev-pos`)?.value ?? r.devPos, ipPos: getFieldEdit(`ip-${id}-ip-pos`)?.value ?? r.ipPos };
  }));
  const errors = validateIpDates(rows);
  const [txt, setTxt] = React.useState(() => IP_SCENARIOS.map((s) => ({ source: getFieldEdit(`ip-${s.id}-source`)?.value ?? "", rationale: getFieldEdit(`ip-${s.id}-rationale`)?.value ?? "" })));
  const setText = (i: number, key: "source" | "rationale", value: string) => {
    setTxt((t) => t.map((x, j) => (j === i ? { ...x, [key]: value } : x)));
    onCell(`ip-${IP_SCENARIOS[i].id}-${key}`, `${IP_SCENARIOS[i].label} ${key}`, value, "");
  };
  const first = React.useRef<HTMLInputElement>(null);
  const order = errors.find((e) => e.startsWith("Dates must")) ?? "";
  React.useEffect(() => first.current?.setCustomValidity(order), [order]);
  const set = (i: number, key: keyof IpDate, value: string) => {
    const s = IP_SCENARIOS[i];
    setRows((r) => r.map((x, j) => (j === i ? { ...x, [key]: value } : x)));
    const col = { date: "date", devPos: "dev-pos", ipPos: "ip-pos" }[key];
    const name = { date: "date", devPos: "Development POS", ipPos: "IP POS" }[key];
    onCell(`ip-${s.id}-${col}`, `${s.label} ${name}`, value, IP_DEFAULTS[i][key]);
  };
  const cell = "h-8 bg-card px-2 text-xs md:text-xs";
  return (
    <div className="flex min-w-0 flex-col gap-1.5 md:col-span-2">
      <div className="flex items-center justify-between gap-2">
        <span id="ip-dates-label" className="text-xs leading-4 font-bold text-ink-900">{field.label} <span aria-hidden className="text-req">*</span></span>
      </div>
      <table aria-labelledby="ip-dates-label" className="w-full border-collapse text-xs text-ink-800">
        <thead>
          <tr>
            <th scope="col" className="border-y border-line-200 bg-surface-sunken px-3 py-2 text-start font-bold text-ink-500">Probable IP dates</th>
            <th scope="col" className="border-y border-line-200 bg-surface-sunken px-3 py-2 text-start font-bold text-ink-500">Date</th>
            <th scope="col" className="border-y border-line-200 bg-surface-sunken px-3 py-2 text-start font-bold text-ink-500">Development POS (%)</th>
            <th scope="col" className="border-y border-line-200 bg-surface-sunken px-3 py-2 text-start font-bold text-ink-500">IP POS (%)</th>
            <th scope="col" className="border-y border-line-200 bg-surface-sunken px-3 py-2 text-start font-bold text-ink-500">Scenarios</th>
            <th scope="col" className="border-y border-line-200 bg-surface-sunken px-3 py-2 text-start font-bold text-ink-500">Source</th>
            <th scope="col" className="border-y border-line-200 bg-surface-sunken px-3 py-2 text-start font-bold text-ink-500">Rationale</th>
          </tr>
        </thead>
        <tbody>
          {IP_SCENARIOS.map((s, i) => (
            <tr key={s.id} className="border-b border-line-200">
              <th scope="row" className="px-3 py-2 text-start font-medium">{s.label}<span className="block text-[11px] font-normal text-ink-500">{s.meaning}</span></th>
              <td className="p-1.5"><DateInput inputRef={i === 0 ? first : undefined} required name={`ip-${s.id}-date`} label={`${s.label} date`} value={rows[i].date} onChange={(v) => set(i, "date", v)} className={cn(cell, "ps-8")} /></td>
              <td className="p-1.5"><Input type="number" required min={0} max={100} step="any" name={`ip-${s.id}-dev-pos`} aria-label={`${s.label} Development POS`} value={rows[i].devPos} onChange={(e) => set(i, "devPos", e.target.value)} className={cell} /></td>
              <td className="p-1.5"><Input type="number" required min={0} max={100} step="any" name={`ip-${s.id}-ip-pos`} aria-label={`${s.label} IP POS`} value={rows[i].ipPos} onChange={(e) => set(i, "ipPos", e.target.value)} className={cell} /></td>
              <td className="p-1.5">
                <select name={`ip-${s.id}-stage`} aria-label={`${s.label} stage`} defaultValue={getFieldEdit(`ip-${s.id}-stage`)?.value ?? STAGE_DEFAULT[i]} onChange={(e) => onCell(`ip-${s.id}-stage`, `${s.label} stage`, e.target.value, STAGE_DEFAULT[i])} className="h-8 w-full rounded-md border border-input bg-card px-2 text-xs">
                  {STAGES.map((o) => <option key={o}>{o}</option>)}
                </select>
              </td>
              <td className="p-1.5"><Input type="text" name={`ip-${s.id}-source`} aria-label={`${s.label} source`} placeholder="Source" value={txt[i].source} onChange={(e) => setText(i, "source", e.target.value)} className={cell} /></td>
              <td className="p-1.5"><Input type="text" name={`ip-${s.id}-rationale`} aria-label={`${s.label} rationale`} placeholder="Rationale" value={txt[i].rationale} onChange={(e) => setText(i, "rationale", e.target.value)} className={cell} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-[11px] leading-4 text-ink-500">
        Development POS: probability the product is development-ready by that date. IP POS: probability no patent litigation blocks that date.
        {/* TODO(business owner): confirm D1 = earlier/optimistic, D2 = expected/base, D3 = delayed. */}
        {" "}D1/D2/D3 meaning is to be confirmed.
      </p>
      {errors.length > 0 && <p role="alert" className="text-[11px] leading-4 text-danger-text">{errors.join(" ")}</p>}
    </div>
  );
}

/** Sandoz launch date is one of the three IP dates only: pick D1, D2 or D3. Stores the chosen date so the forecast window and life cycle keep working. */
const LAUNCH_LABELS = ["D1-Launch", "D2-Early Launch", "D3-Late launch"];
function LaunchScenario({ field, onSave }: { field: FieldDef; onSave: (f: FieldDef, value: string) => void }) {
  const d = [0, 1, 2].map((i) => useFieldValue(`ip-${IP_SCENARIOS[i].id}-date`, IP_DEFAULTS[i].date)); // eslint-disable-line react-hooks/rules-of-hooks -- fixed length
  const [sel, setSel] = React.useState(() => Math.max(0, d.indexOf(getFieldEdit(field.id)?.value ?? "")));
  React.useEffect(() => { if (getFieldEdit(field.id)?.value !== d[sel]) onSave(field, d[sel]); }, [d[sel]]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <select id={`f-${field.id}`} aria-label={field.label} value={sel} onChange={(e) => setSel(+e.target.value)} className={cn(CONTROL, "bg-card")}>
      {LAUNCH_LABELS.map((l, i) => <option key={l} value={i}>{l} ({d[i]})</option>)}
    </select>
  );
}

/** ATC and NFC levels: two label + input columns side by side; each level is stored under its own id (atc1, nfc2, ...). */
function CodeTable({ field, onCell }: { field: Extract<FieldDef, { kind: "codes" }>; onCell: (id: string, label: string, value: string, original: string) => void }) {
  return (
    <div role="group" aria-labelledby="codes-label" className="flex min-w-0 flex-col gap-2 md:col-span-2">
      <span id="codes-label" className="text-xs leading-4 font-bold text-ink-900">{field.label}</span>
      <div className="grid gap-x-6 gap-y-2 md:grid-cols-2">
        {field.groups.map((g) => (
          <div key={g.labels[0]} className="flex flex-col gap-2">
            {g.labels.map((l) => {
              const id = l.toLowerCase();
              return (
                <div key={l} className="grid grid-cols-[4rem_minmax(0,16rem)] items-center gap-3">
                  <label htmlFor={`f-${id}`} className="text-xs font-medium text-ink-800">{l}</label>
                  <Input id={`f-${id}`} name={id} maxLength={g.max} defaultValue={getFieldEdit(id)?.value ?? ""} onChange={(e) => onCell(id, l, e.target.value, "")} className="h-9 bg-card px-2 text-sm" />
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {field.hint && <p className="text-[11px] leading-4 text-ink-500">{field.hint}</p>}
    </div>
  );
}

/** Dosage form + strength as one field: any number of entries. Saved as "Form strength; Form strength". */
function DosageEntries({ field, onCell }: { field: Extract<FieldDef, { kind: "dosage" }>; onCell: (id: string, label: string, value: string, original: string) => void }) {
  const parse = (v: string) => v.split("; ").filter(Boolean).map((e) => { const form = field.options.find((o) => e.startsWith(o)) ?? field.options[0]; return { form, strength: e.slice(form.length).trim() }; });
  const [rows, setRows] = React.useState(() => parse(getFieldEdit(field.id)?.value ?? initial(field)));
  const commit = (next: typeof rows) => { setRows(next); onCell(field.id, field.label, next.map((r) => `${r.form} ${r.strength}`.trim()).join("; "), initial(field)); };
  const set = (i: number, patch: Partial<(typeof rows)[number]>) => commit(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <div className="flex w-full flex-col gap-2">
      {rows.map((r, i) => (
        <div key={i} className="flex items-center gap-2">
          <select aria-label={`Dosage form ${i + 1}`} value={r.form} onChange={(e) => set(i, { form: e.target.value })} className="h-9 min-w-0 flex-1 rounded-md border border-input bg-card px-2 text-sm">
            {field.options.map((o) => <option key={o}>{o}</option>)}
          </select>
          <Input aria-label={`Strength ${i + 1}`} required placeholder="e.g. 0.2 mg" value={r.strength} onChange={(e) => set(i, { strength: e.target.value })} className="h-9 min-w-0 flex-1 text-sm" />
          <button type="button" aria-label={`Remove entry ${i + 1}`} disabled={rows.length === 1} onClick={() => commit(rows.filter((_, j) => j !== i))} className="px-2 text-ink-500 hover:text-ink-900 disabled:opacity-30">✕</button>
        </div>
      ))}
      <button type="button" onClick={() => commit([...rows, { form: field.options[0], strength: "" }])} className="self-start text-xs font-semibold text-brand-600 hover:underline">+ Add another dosage form &amp; strength</button>
    </div>
  );
}

/** Fields are uncontrolled; changes are recorded in the edit store (so Results can list them) and restored on return. */
export function ScopeFields({ fields, step = "scope" }: { fields: FieldDef[]; step?: string }) {
  const start = (f: FieldDef) => getFieldEdit(f.id)?.value ?? initial(f);
  // Live values, for the fields that depend on another (Bulk up, Therapy area, Launch date).
  const [vals, setVals] = React.useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.id, start(f)])));
  const save = (f: FieldDef, value: string) => {
    setVals((v) => ({ ...v, [f.id]: value }));
    setFieldEdit({ id: f.id, step, label: f.label, value, original: initial(f) });
  };
  const onCell = (id: string, label: string, value: string, original: string) => setFieldEdit({ id, step, label, value, original });
  const record = (e: React.ChangeEvent<HTMLDivElement>) => {
    const f = fields.find((x) => x.id === (e.target as HTMLInputElement).name);
    if (f && f.kind !== "multiselect" && f.kind !== "ipdates" && f.kind !== "dosage" && f.kind !== "codes") save(f, (e.target as HTMLInputElement).value);
  };
  const launch = vals["sandoz-launch-date"] ?? getFieldEdit("sandoz-launch-date")?.value ?? DEFAULT_LAUNCH;
  const suggestions = INDICATIONS_BY_TA[vals["therapy-area"]] ?? [];
  return (
    <div className="grid gap-6 md:grid-cols-2" onChange={record}>
      {fields.filter((f) => { if (!f.showWhen) return true; const [k, v] = f.showWhen.split("="); return v ? vals[k] === v : !!vals[k]; }).map((f) => {
        if (f.kind === "ipdates") return <IpDates key={f.id} field={f} onCell={onCell} />;
        if (f.kind === "dosage") return <div key={f.id} className="md:col-span-2"><Field id={`f-${f.id}`} label={f.label} source={f.source} required><DosageEntries field={f} onCell={onCell} /></Field></div>;
        if (f.kind === "codes") return <CodeTable key={f.id} field={f} onCell={onCell} />;
        const required = !f.optional && f.kind !== "readonly";
        return (
          <Field key={f.id} id={`f-${f.id}`} label={f.label} source={f.source} required={required}>
            {f.kind === "multiselect" && <MultiSelect id={`f-${f.id}`} name={f.id} options={f.options} allowCustom={f.allowCustom} defaultValue={start(f) ? start(f).split(", ") : []} onChange={(sel) => save(f, sel.join(", "))} />}
            {f.kind === "select" && <SelectInput id={`f-${f.id}`} name={f.id} options={f.options} defaultValue={start(f)} required={required} disabled={f.locked} />}
            {f.kind === "text" && <><TextInput id={`f-${f.id}`} name={f.id} defaultValue={start(f)} required={required} list={f.id === "indication" ? "indication-options" : undefined} />{f.id === "indication" && <datalist id="indication-options">{suggestions.map((s) => <option key={s} value={s} />)}</datalist>}</>}
            {f.kind === "year" && <TextInput id={`f-${f.id}`} name={f.id} type="number" defaultValue={start(f)} required />}
            {f.kind === "verified" && <VerifiedInput id={`f-${f.id}`} name={f.id} defaultValue={start(f)} />}
            {f.kind === "date" && f.id === "sandoz-launch-date" && <LaunchScenario field={f} onSave={save} />}
            {f.kind === "date" && f.id !== "sandoz-launch-date" && <DateInput id={`f-${f.id}`} name={f.id} defaultValue={start(f)} required />}
            {f.kind === "readonly" && <output id={`f-${f.id}`} className={`${CONTROL} flex items-center bg-surface-sunken text-ink-700`}>{lifecycleStage(launch)}</output>}
          </Field>
        );
      })}
    </div>
  );
}

export type { FieldDef };

export function ScopeScreen({ id }: { id: string }) {
  return (
    <SetupPage
      id={id}
      slug="scope"
      title="Scope Configuration"
      subtitle="Define the primary parameters, level of granularity, and volume definitions for your forecast."
    >
      <ScopeFields fields={SCOPE_FIELDS} />
      <Callout icon="callout-info" title="About Scope Configuration">
        Define foundational scope dimensions, forecasting boundaries, anatomical classifications, and volumetric base metrics for the target life cycle model. These baseline parameters dictate algorithmic engine selection in subsequent configuration steps. Countries are collected by name only; regions are mapped by back-end rules.
      </Callout>
    </SetupPage>
  );
}
