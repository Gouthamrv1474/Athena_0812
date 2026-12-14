"use client";

import * as React from "react";
import { useCatalogRole } from "../use-role";
import { CATALOG_LOCK_HINT } from "@/lib/forecast-rules";
import { Badge, Button, CellInput, CellTextarea, DataCard, Icon, PlainButton, td, th } from "../ui";

type Sku = { form: string; strength: string; size: string; description: string };
const FORMS = ["Pre-filled pen", "Pre-filled syringe", "Vial", "Tablet", "Capsule"];
/** Pack details follow one convention: dosage form, strength, pack size. E.g. "Pre-filled pen (0.25 mg) 1". */
const packOf = (s: Sku) => `${s.form} (${s.strength}) ${s.size}`.trim();

const LOREM = "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";
const INITIAL: Sku[] = [
  { form: "Pre-filled pen", strength: "0.25 mg", size: "1", description: LOREM },
  { form: "Pre-filled syringe", strength: "0.25 mg", size: "1", description: LOREM },
  { form: "Vial", strength: "0.25 mg", size: "1", description: "" },
];
const EMPTY: Sku = { form: "", strength: "", size: "", description: "" };

const COLS = [
  { id: "pack", className: "w-[36%]" },
  { id: "description", className: "w-[36%]" },
  { id: "status", className: "w-[14%]" },
  { id: "actions", className: "w-[14%]" },
];

/** "Vial (0.25 mg) 1": the strength is shown bold. */
function PackLabel({ sku }: { sku: Sku }) {
  return <>{sku.form} <b className="font-bold text-ink-900">({sku.strength})</b> <span className="text-ink-500">· Pack size: {sku.size}</span></>;
}

/** Editable row: used both to edit an existing selling unit ("Update") and to add one ("Done"). */
function EditRow({ value, onChange, action, onSubmit, placeholders }: { value: Sku; onChange: (v: Sku) => void; action: string; onSubmit: () => void; placeholders?: boolean }) {
  return (
    <tr>
      <td className="p-3 align-top">
        <div className="flex gap-1.5">
          <CellInput aria-label="Dosage form" list="sku-forms" value={value.form} placeholder="Dosage form" onChange={(e) => onChange({ ...value, form: e.target.value })} />
          <CellInput aria-label="Strength" value={value.strength} placeholder="Strength, e.g. 0.25 mg" onChange={(e) => onChange({ ...value, strength: e.target.value })} />
          <CellInput aria-label="Pack size" value={value.size} placeholder="Pack size, e.g. 1" onChange={(e) => onChange({ ...value, size: e.target.value })} />
        </div>
        <datalist id="sku-forms">{FORMS.map((x) => <option key={x} value={x} />)}</datalist>
      </td>
      <td colSpan={2} className="p-3 align-top">
        <CellTextarea aria-label="Description (optional)" value={value.description} placeholder={placeholders ? "Enter Description" : undefined} onChange={(e) => onChange({ ...value, description: e.target.value })} />
      </td>
      <td className="p-3 align-middle">
        <Button sm onClick={onSubmit}>{action}</Button>
      </td>
    </tr>
  );
}

/** Selling unit and pack details: add, edit, delete. TODO: auto-map from SANITY when available (mock rows until the pull is wired). */
export function SkuSection() {
  const { canEdit } = useCatalogRole();
  const [skus, setSkus] = React.useState(INITIAL);
  const [editing, setEditing] = React.useState<number | null>(null);
  const [draft, setDraft] = React.useState<Sku>(EMPTY);
  const [adding, setAdding] = React.useState<Sku>(EMPTY);

  return (
    <>
      <DataCard
        title={
          <>
            Selling unit details <Badge tone="count">{skus.length} selling units configured</Badge>
          </>
        }
        actions={
          <>
            <Button variant="secondary" sm><Icon name="filter" />Filter</Button>
            <Button variant="secondary" sm><Icon name="download" />Export</Button>
            {canEdit ? <Button sm><Icon name="plus" />Add New</Button> : <Button sm disabled title={CATALOG_LOCK_HINT}><Icon name="plus" />Add New</Button>}
          </>
        }
      >
        <table className="w-full min-w-160 border-collapse text-xs leading-4 text-ink-800">
          <caption className="sr-only">Configured selling units</caption>
          <colgroup>{COLS.map((c) => <col key={c.id} className={c.className} />)}</colgroup>
          <thead>
            <tr>
              <th scope="col" className={th}>Pack Details <small className="block font-normal tracking-normal normal-case">(Dosage form, strength, pack size)</small></th>
              <th scope="col" className={th}>
                Description <small className="block font-normal tracking-normal normal-case">(Optional)</small>
              </th>
              <th scope="col" className={th}>Status</th>
              <th scope="col" className={th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {skus.map((s, i) =>
              editing === i ? (
                <EditRow
                  key={i}
                  value={draft}
                  onChange={setDraft}
                  action="Update"
                  onSubmit={() => {
                    setSkus(skus.map((x, j) => (j === i ? draft : x)));
                    setEditing(null);
                  }}
                />
              ) : (
                <tr key={i}>
                  <td className={td}><PackLabel sku={s} /></td>
                  <td className={td}><span className="text-ink-500">{s.description || "-"}</span></td>
                  <td className={td}><Badge dot>Active</Badge></td>
                  <td className={td}>
                    {canEdit ? <div className="flex gap-1">
                      <PlainButton
                        aria-label={`Edit ${packOf(s)}`}
                        onClick={() => {
                          setEditing(i);
                          setDraft(s);
                        }}
                      >
                        <Icon name="pencil" />
                      </PlainButton>
                      <PlainButton aria-label={`Delete ${packOf(s)}`} onClick={() => setSkus(skus.filter((_, j) => j !== i))}>
                        <Icon name="trash" />
                      </PlainButton>
                    </div> : <span className="text-ink-500" title={CATALOG_LOCK_HINT}>Locked</span>}
                  </td>
                </tr>
              ),
            )}
            {canEdit && <EditRow
              value={adding}
              onChange={setAdding}
              action="Done"
              placeholders
              onSubmit={() => {
                if (!adding.form.trim() || !adding.strength.trim() || !adding.size.trim()) return;
                setSkus([...skus, adding]);
                setAdding(EMPTY);
              }}
            />}
          </tbody>
        </table>
      </DataCard>
      <p className="-mt-3 text-[11px] leading-4 text-ink-500">Selling unit and pack details are mapped automatically when available, and stay editable.</p>
    </>
  );
}
