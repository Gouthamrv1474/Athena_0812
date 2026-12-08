"use client";

import * as React from "react";
import { Callout } from "../ui";
import { DateInput, Field, MultiSelect, SelectInput, TextInput, VerifiedInput, CONTROL } from "../form";
import { SetupPage } from "../chrome";
import { Input } from "@/components/ui/input";
import { getFieldEdit, setFieldEdit } from "@/lib/edit-store";
import { DEFAULT_LAUNCH, IP_SCENARIOS, lifecycleStage, validateIpDates, type IpDate } from "@/lib/forecast-rules";
import { INDICATIONS_BY_TA, SCOPE_FIELDS, type FieldDef } from "@/lib/setup-fields";

const initial = (f: FieldDef): string => {
  if (f.kind === "multiselect") return f.selected.join(", ");
  if (f.kind === "select") return f.selected ?? f.options[0];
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
        <span className="text-[11px] leading-[16.5px] text-ink-500">Source: SANITY (editable)</span>
      </div>
      <table aria-labelledby="ip-dates-label" className="w-full border-collapse text-xs text-ink-800">
        <thead>
          <tr>
            <th scope="col" className="border-y border-line-200 bg-surface-sunken px-3 py-2 text-start font-bold text-ink-500">Scenario</th>
            <th scope="col" className="border-y border-line-200 bg-surface-sunken px-3 py-2 text-start font-bold text-ink-500">Date</th>
            <th scope="col" className="border-y border-line-200 bg-surface-sunken px-3 py-2 text-start font-bold text-ink-500">Development POS (%)</th>
            <th scope="col" className="border-y border-line-200 bg-surface-sunken px-3 py-2 text-start font-bold text-ink-500">IP POS (%)</th>
          </tr>
        </thead>
        <tbody>
          {IP_SCENARIOS.map((s, i) => (
            <tr key={s.id} className="border-b border-line-200">
              <th scope="row" className="px-3 py-2 text-start font-medium">{s.label}<span className="block text-[11px] font-normal text-ink-500">{s.meaning}</span></th>
              <td className="p-1.5"><Input ref={i === 0 ? first : undefined} type="date" required name={`ip-${s.id}-date`} aria-label={`${s.label} date`} value={rows[i].date} onChange={(e) => set(i, "date", e.target.value)} className={cell} /></td>
              <td className="p-1.5"><Input type="number" required min={0} max={100} step="any" name={`ip-${s.id}-dev-pos`} aria-label={`${s.label} Development POS`} value={rows[i].devPos} onChange={(e) => set(i, "devPos", e.target.value)} className={cell} /></td>
              <td className="p-1.5"><Input type="number" required min={0} max={100} step="any" name={`ip-${s.id}-ip-pos`} aria-label={`${s.label} IP POS`} value={rows[i].ipPos} onChange={(e) => set(i, "ipPos", e.target.value)} className={cell} /></td>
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

/** Fields are uncontrolled; changes are recorded in the edit store (so Results can list them) and restored on return. */
export function ScopeFields({ fields, step = "scope" }: { fields: FieldDef[]; step?: string }) {
  const start = (f: FieldDef) => getFieldEdit(f.id)?.value ?? initial(f);
  // Live values, for the fields that depend on another (Rest of region, Therapy area, Launch date).
  const [vals, setVals] = React.useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.id, start(f)])));
  const save = (f: FieldDef, value: string) => {
    setVals((v) => ({ ...v, [f.id]: value }));
    setFieldEdit({ id: f.id, step, label: f.label, value, original: initial(f) });
  };
  const onCell = (id: string, label: string, value: string, original: string) => setFieldEdit({ id, step, label, value, original });
  const record = (e: React.ChangeEvent<HTMLDivElement>) => {
    const f = fields.find((x) => x.id === (e.target as HTMLInputElement).name);
    if (f && f.kind !== "multiselect" && f.kind !== "ipdates") save(f, (e.target as HTMLInputElement).value);
  };
  const launch = vals["sandoz-launch-date"] ?? getFieldEdit("sandoz-launch-date")?.value ?? DEFAULT_LAUNCH;
  const suggestions = INDICATIONS_BY_TA[vals["therapy-area"]] ?? [];
  return (
    <div className="grid gap-6 md:grid-cols-2" onChange={record}>
      {fields.filter((f) => !f.showWhen || vals[f.showWhen]).map((f) => {
        if (f.kind === "ipdates") return <IpDates key={f.id} field={f} onCell={onCell} />;
        const required = !f.optional && f.kind !== "readonly";
        return (
          <Field key={f.id} id={`f-${f.id}`} label={f.label} source={f.source} required={required}>
            {f.kind === "multiselect" && <MultiSelect id={`f-${f.id}`} name={f.id} options={f.options} allowCustom={f.allowCustom} defaultValue={start(f) ? start(f).split(", ") : []} onChange={(sel) => save(f, sel.join(", "))} />}
            {f.kind === "select" && <SelectInput id={`f-${f.id}`} name={f.id} options={f.options} defaultValue={start(f)} required={required} disabled={f.locked} />}
            {f.kind === "text" && <><TextInput id={`f-${f.id}`} name={f.id} defaultValue={start(f)} required={required} list={f.id === "indication" ? "indication-options" : undefined} />{f.id === "indication" && <datalist id="indication-options">{suggestions.map((s) => <option key={s} value={s} />)}</datalist>}</>}
            {f.kind === "year" && <TextInput id={`f-${f.id}`} name={f.id} type="number" defaultValue={start(f)} required />}
            {f.kind === "verified" && <VerifiedInput id={`f-${f.id}`} name={f.id} defaultValue={start(f)} />}
            {f.kind === "date" && <DateInput id={`f-${f.id}`} name={f.id} defaultValue={start(f)} required />}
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
