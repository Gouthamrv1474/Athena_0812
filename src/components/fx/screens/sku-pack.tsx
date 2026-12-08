"use client";

import * as React from "react";
import { Badge, Button, CellInput, CellTextarea, DataCard, Icon, PlainButton, td, th } from "../ui";

type Sku = { pack: string; description: string };

const LOREM = "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";
const INITIAL: Sku[] = [
  { pack: "1 Pre-filled pen (0.25 mg)", description: LOREM },
  { pack: "1 Pre-filled Syring (0.25 mg)", description: LOREM },
  { pack: "1 VIAL (0.25 mg)", description: "" },
];
const EMPTY: Sku = { pack: "", description: "" };

const COLS = ["w-[26%]", "w-[46%]", "w-[14%]", "w-[14%]"];

/** "1 VIAL (0.25 mg)": the trailing strength is shown bold on its own line when there is one. */
function PackLabel({ pack }: { pack: string }) {
  const m = /^(.*?)\s*(\([^)]*\))$/.exec(pack);
  return m ? <>{m[1]} <b className="font-bold text-ink-900">{m[2]}</b></> : <>{pack}</>;
}

/** Editable row: used both to edit an existing SKU ("Update") and to add one ("Done"). */
function EditRow({ value, onChange, action, onSubmit, placeholders }: { value: Sku; onChange: (v: Sku) => void; action: string; onSubmit: () => void; placeholders?: boolean }) {
  return (
    <tr>
      <td className="p-3 align-top">
        <CellInput aria-label="Pack details" value={value.pack} placeholder={placeholders ? "Enter Details" : undefined} onChange={(e) => onChange({ ...value, pack: e.target.value })} />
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

/** SKU and pack details: add, edit, delete. TODO: auto-map from SANITY when available (mock rows until the pull is wired). */
export function SkuSection() {
  const [skus, setSkus] = React.useState(INITIAL);
  const [editing, setEditing] = React.useState<number | null>(null);
  const [draft, setDraft] = React.useState<Sku>(EMPTY);
  const [adding, setAdding] = React.useState<Sku>(EMPTY);

  return (
    <>
      <DataCard
        title={
          <>
            Volume &amp; SKU details <Badge tone="count">{skus.length} SKUs Configured</Badge>
          </>
        }
        actions={
          <>
            <Button variant="secondary" sm><Icon name="filter" />Filter</Button>
            <Button variant="secondary" sm><Icon name="download" />Export</Button>
            <Button sm><Icon name="plus" />Add New</Button>
          </>
        }
      >
        <table className="w-full min-w-160 border-collapse text-xs leading-4 text-ink-800">
          <caption className="sr-only">Configured SKUs</caption>
          <colgroup>{COLS.map((c) => <col key={c} className={c} />)}</colgroup>
          <thead>
            <tr>
              <th scope="col" className={th}>Pack Details</th>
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
                  <td className={td}><PackLabel pack={s.pack} /></td>
                  <td className={td}><span className="text-ink-500">{s.description || "-"}</span></td>
                  <td className={td}><Badge dot>Active</Badge></td>
                  <td className={td}>
                    <div className="flex gap-1">
                      <PlainButton
                        aria-label={`Edit ${s.pack}`}
                        onClick={() => {
                          setEditing(i);
                          setDraft(s);
                        }}
                      >
                        <Icon name="pencil" />
                      </PlainButton>
                      <PlainButton aria-label={`Delete ${s.pack}`} onClick={() => setSkus(skus.filter((_, j) => j !== i))}>
                        <Icon name="trash" />
                      </PlainButton>
                    </div>
                  </td>
                </tr>
              ),
            )}
            <EditRow
              value={adding}
              onChange={setAdding}
              action="Done"
              placeholders
              onSubmit={() => {
                if (!adding.pack.trim()) return;
                setSkus([...skus, adding]);
                setAdding(EMPTY);
              }}
            />
          </tbody>
        </table>
      </DataCard>
      <p className="-mt-3 text-[11px] leading-4 text-ink-500">Source: SANITY. SKU and pack details are mapped automatically when available, and stay editable.</p>
    </>
  );
}
