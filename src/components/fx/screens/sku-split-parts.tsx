"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Button, CellInput, Icon, PlainButton } from "../ui";
import { Dialog } from "../dialog";
import { CONTROL, DateInput } from "../form";
import { useCatalogRole } from "../use-role";
import { CATALOG_LOCK_HINT } from "@/lib/forecast-rules";
import { DEFAULT_SPLIT, SELLING_UNITS } from "@/lib/selling-units";
import { MonthRangeChip, useVisibleMonths } from "./month-range";

/* Shared by Market Segmentation and Launch Details: Selling unit-split banner, matrix card chrome,
   matrix tables, collapsible groups and the three selling unit dialogs. */


/** Selling unit split choice, set by Add selling units on Demand / Revenue and followed (read-only) by Launch Details. */
let splitValue: "yes" | "no" = "no";
const splitListeners = new Set<() => void>();
export const setSplitValue = (v: "yes" | "no") => { splitValue = v; splitListeners.forEach((l) => l()); };
export const useSplit = () => React.useSyncExternalStore((cb) => { splitListeners.add(cb); return () => { splitListeners.delete(cb); }; }, () => splitValue, () => "no" as const);

export const SKUS = SELLING_UNITS;

/** Split % per selling unit (same order as SKUS), shared so Results and Launch Details read what Segmentation saved. */
let splitPct = DEFAULT_SPLIT;
const pctListeners = new Set<() => void>();
export const setSplitPct = (v: number[]) => { splitPct = v; pctListeners.forEach((l) => l()); };
export const useSplitPct = () => React.useSyncExternalStore((cb) => { pctListeners.add(cb); return () => { pctListeners.delete(cb); }; }, () => splitPct, () => DEFAULT_SPLIT);

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export type MatrixRow = { label: string; kind?: "text" | "date"; value: string };

const MTH = "p-2 text-start align-middle";

/** Even shares that add up to 100 %: any remainder goes to the first row. */
export const evenShares = (labels: string[]): MatrixRow[] => {
  const base = Math.floor(100 / labels.length);
  return labels.map((label, i) => ({ label, value: `${i === 0 ? 100 - base * (labels.length - 1) : base} %` }));
};
const num = (v: string | undefined) => parseFloat(v ?? "") || 0;

/** One matrix table. Input names: `${prefix}-${slug(label)}-${col}`. With `total`, % cells are tracked and a Total row shows each month's sum (red unless 100 %). */
export function MatrixTable({ caption, first, prefix, rows, total }: { caption: string; first: string; prefix: string; rows: MatrixRow[]; total?: boolean }) {
  const months = useVisibleMonths();
  const [edits, setEdits] = React.useState<Record<string, string>>({});
  const cellKey = (label: string, idx: number) => `${label}|${idx}`;
  const valueOf = (r: MatrixRow, idx: number) => edits[cellKey(r.label, idx)] ?? r.value;
  return (
    <table className="w-max min-w-full border-collapse text-xs leading-4 text-ink-800">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          <th scope="col" className={cn(MTH, "w-36 border-y border-line-200 bg-surface-sunken py-4 ps-4 font-semibold")}>
            {first}
          </th>
          {months.map(({ label: m }) => (
            <th key={m} scope="col" className={cn(MTH, "border-y border-line-200 bg-surface-sunken py-4 ps-4 font-semibold")}>
              {m}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label} className="border-b border-line-200 last:border-b-0">
            <th scope="row" className={cn(MTH, "ps-4 font-medium")}>
              {r.label}
            </th>
            {months.map(({ label: m, idx }) => (
              <td key={m} className={MTH}>
                {r.kind === "date" ? (
                  <DateInput name={`${prefix}-${slug(r.label)}-${idx + 1}`} defaultValue={r.value} label={`${r.label} ${m}`} />
                ) : (
                  total ? (
                    <CellInput type="text" name={`${prefix}-${slug(r.label)}-${idx + 1}`} value={valueOf(r, idx)} onChange={(e) => setEdits((o) => ({ ...o, [cellKey(r.label, idx)]: e.target.value }))} aria-label={`${r.label} ${m}`} />
                  ) : (
                    <CellInput type="text" name={`${prefix}-${slug(r.label)}-${idx + 1}`} defaultValue={r.value} aria-label={`${r.label} ${m}`} />
                  )
                )}
              </td>
            ))}
          </tr>
        ))}
        {total && (
          <tr className="border-t border-line-200 bg-surface-sunken">
            <th scope="row" className={cn(MTH, "ps-4 font-bold")}>Total</th>
            {months.map(({ label: m, idx }) => {
              const sum = Math.round(rows.reduce((t, r) => t + num(valueOf(r, idx)), 0) * 100) / 100;
              return <td key={m} className={cn(MTH, "font-bold tabular-nums", sum === 100 ? "text-success-700" : "text-req")}>{sum} %</td>;
            })}
          </tr>
        )}
      </tbody>
    </table>
  );
}

/** Native <details> group with the blue left rail. */
export function MatrixGroup({ title, defaultOpen, children }: { title: string; defaultOpen?: boolean; children: React.ReactNode }) {
  return (
    <details open={defaultOpen} className="group min-w-0 border-t border-line-200">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-surface-sunken px-4 py-3 text-xs leading-4 font-bold text-info-700 [&::-webkit-details-marker]:hidden">
        {title}
        <Icon name="chevron-grey" className="-rotate-90 transition-transform group-open:rotate-0" />
      </summary>
      <div className="overflow-x-auto border-s-4 border-info-500">{children}</div>
    </details>
  );
}

export function ExportButton() {
  return (
    <Button variant="tonal" sm>
      <Icon name="download" />
      Export Matrix
    </Button>
  );
}

export const MATRIX_BAR = "flex flex-wrap items-center justify-between gap-3 px-4 pt-4";
export const MATRIX_TITLE = "text-sm leading-5 font-bold text-ink-900";

/** Banner + collapsible matrix card + the three dialogs. `renderBody(split)` supplies the matrix content. */
export function SkuSplitShell({
  titleId,
  title,
  renderBody,
  readOnly,
}: {
  titleId: string;
  title: string;
  /** Follow the selling unit split chosen on Demand / Revenue: no banner, no configuration. */
  readOnly?: boolean;
  renderBody: (split: "yes" | "no", openNewSku: () => void) => React.ReactNode;
}) {
  const { canEdit } = useCatalogRole();
  const split = useSplit();
  const setSplit = setSplitValue;
  const [draft, setDraft] = React.useState<"yes" | "no">(split);
  const [dlg, setDlg] = React.useState<null | "config" | "sku" | "new">(null);
  const [collapsed, setCollapsed] = React.useState(false);
  const close = () => setDlg(null);
  const cancel = <Button variant="secondary" onClick={close}>Cancel</Button>;
  const update = (
    <Button variant="dark" onClick={close}>
      Update Calculation <Icon name="check" />
    </Button>
  );

  return (
    <>
      {!readOnly && split === "no" && (
        <aside aria-labelledby="split-title" className="flex flex-wrap items-center gap-3.5 rounded-fx-lg border border-brand-border bg-brand-50 px-[17px] pt-[25px] pb-[17px]">
          <span className="flex size-9 flex-none items-center justify-center">
            <Icon name="callout-archive" />
          </span>
          <div className="flex min-w-48 flex-1 flex-col gap-2">
            <h2 id="split-title" className="text-xs leading-4 font-bold text-brand-800">Do you want selling unit split?</h2>
            <p className="text-xs leading-[19.5px] text-ink-600">
              Selling unit split allows aggregated demand volume to be calculated based on individual selling unit product pack sizes. Add selling unit splits to proceed with selling unit-level demand estimation.
            </p>
          </div>
          <Button sm className="ms-auto" disabled={!canEdit} title={canEdit ? undefined : CATALOG_LOCK_HINT} onClick={() => setDlg("sku")}>Add selling unit split</Button>
        </aside>
      )}

      <section aria-labelledby={titleId} className="flex min-w-0 flex-1 flex-col gap-6 overflow-hidden rounded-fx-xl border border-line-200 bg-white shadow-fx-sm">
        <div className={MATRIX_BAR}>
          <div className="flex items-center gap-3">
            <h2 id={titleId} className={MATRIX_TITLE}>{title}</h2>
            {!readOnly && (
              <Button variant="tonal" sm aria-haspopup="dialog" onClick={() => setDlg("config")}>
                Selling unit split <Icon name="chevron-grey" />
              </Button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {!readOnly && <MonthRangeChip />}
            <ExportButton />
            <PlainButton aria-expanded={!collapsed} aria-label={`Collapse ${title}`} onClick={() => setCollapsed((c) => !c)}>
              <Icon name="chevron-grey" className={cn("transition-transform", collapsed && "rotate-180")} />
            </PlainButton>
          </div>
        </div>
        <div hidden={collapsed}>{renderBody(split, () => canEdit && setDlg("new"))}</div>
      </section>

      {!readOnly && (
        <>
      <Dialog
        open={dlg === "config"}
        onClose={close}
        title="Configuration"
        footer={
          <>
            {cancel}
            <Button
              variant="dark"
              onClick={() => {
                setSplit(draft);
                close();
              }}
            >
              Save Configuration &amp; Proceed <Icon name="check" />
            </Button>
          </>
        }
      >
        <h3 className={SECTION_LABEL}>{title}</h3>
        <div className="flex flex-col gap-3 rounded-fx-lg border border-line-200 bg-surface-sunken p-4">
          <div className="flex items-center justify-between gap-3">
            <h4 id="q-split" className="text-sm leading-5 font-bold text-ink-900">Do you want selling unit split?</h4>
            <span className="text-[11px] italic text-ink-400">Mandatory</span>
          </div>
          <fieldset aria-labelledby="q-split" className="grid grid-cols-2 gap-3 border-0 p-0">
            <RadioCard value="yes" label="Yes" badge="Enabled" tone="ok" draft={draft} setDraft={setDraft} />
            <RadioCard value="no" label="No" badge="Selected" tone="info" draft={draft} setDraft={setDraft} />
          </fieldset>
          {draft === "no" && <p className={HINT}>Aggregated demand volume will be computed without dis-aggregating individual product pack sizes.</p>}
        </div>
        {draft === "yes" && (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="f-cfg-sku" className={SECTION_LABEL}>Select Selling units</label>
              <button type="button" className={LINK}>Select All (4)</button>
            </div>
            <div className="relative flex">
              <input id="f-cfg-sku" type="text" defaultValue="Selling unit" className={cn(CONTROL, "ps-10")} />
              <Icon name="search" className="pointer-events-none absolute inset-y-0 start-3.5 my-auto" />
            </div>
            <p className={HINT}>Selected selling unit portfolio (4):</p>
            <SkuChips />
          </div>
        )}
      </Dialog>

      <Dialog open={dlg === "sku"} onClose={close} title="Add selling unit split" footer={<>{cancel}{update}</>}>
        <h3 className={SECTION_LABEL}>Selling unit Selection</h3>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="f-new-sku" className="text-xs leading-4 font-bold text-ink-900">
              New Selling units <span aria-hidden className="text-req">*</span>
            </label>
            <button type="button" className={LINK}>No Selection</button>
          </div>
          <div className="relative flex">
            <input id="f-new-sku" type="text" placeholder="Search" className={cn(CONTROL, "ps-10 pe-8")} />
            <Icon name="search" className="pointer-events-none absolute inset-y-0 start-3.5 my-auto" />
            <Icon name="chevron-down" className="pointer-events-none absolute inset-y-0 end-2 my-auto" />
          </div>
          <p className={HINT}>Add selling unit splits to proceed with selling unit-level demand estimation.</p>
        </div>
        <p className={HINT}>Selected selling unit portfolio (4):</p>
        <SkuChips />
      </Dialog>

      <Dialog open={dlg === "new"} onClose={close} title="Add new selling unit" footer={<>{cancel}{update}</>}>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base leading-6 font-bold text-ink-900">Selling unit Selection</h3>
          <button type="button" className={LINK}>Select All (4)</button>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="f-add-sku" className="sr-only">Search selling units</label>
          <div className="relative flex">
            <input id="f-add-sku" type="text" placeholder="Search" className={cn(CONTROL, "h-[41px] ps-10 pe-8 text-sm leading-5 text-ink-900")} />
            <Icon name="search" className="pointer-events-none absolute inset-y-0 start-3.5 my-auto" />
            <Icon name="chevron-down" className="pointer-events-none absolute inset-y-0 end-2 my-auto" />
          </div>
        </div>
        <p className={HINT}>Selected selling unit portfolio (4):</p>
        <SkuChips />
      </Dialog>
        </>
      )}
    </>
  );
}

const SECTION_LABEL = "text-xs leading-4 font-bold text-accent-800 ";
const HINT = "text-[11px] leading-[16.5px] text-ink-500";
const LINK = "p-0 text-xs font-medium text-brand-600 hover:underline";

function RadioCard({
  value,
  label,
  badge,
  tone,
  draft,
  setDraft,
}: {
  value: "yes" | "no";
  label: string;
  badge: string;
  tone: "ok" | "info";
  draft: string;
  setDraft: (v: "yes" | "no") => void;
}) {
  return (
    <label className="group flex cursor-pointer items-center gap-2 rounded-fx-md border border-line-200 bg-surface-sunken p-3 text-xs text-ink-400 has-checked:border-2 has-checked:border-brand-900 has-checked:bg-white has-checked:font-bold has-checked:text-ink-900 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-600">
      <input type="radio" name="split" value={value} checked={draft === value} onChange={() => setDraft(value)} className="m-0 accent-brand-600" /> {label}
      <span
        className={cn(
          "ms-auto hidden rounded-fx-sm px-2 text-[10px] leading-4 font-semibold group-has-checked:inline-block",
          tone === "ok" ? "bg-success-bg text-success-700" : "bg-brand-100 text-brand-600",
        )}
      >
        {badge}
      </span>
    </label>
  );
}

function SkuChips() {
  return (
    <ul aria-label="Selected selling unit portfolio" className="flex flex-wrap gap-2">
      {SKUS.map((s) => (
        <li key={s.n} className="inline-flex items-center gap-2 rounded-fx-md border border-brand-border bg-brand-25 px-3 py-1 text-xs leading-5 text-ink-800">
          <strong className="border-e border-line-300 pe-2 font-bold">{s.n}</strong> {s.d}
          <button type="button" aria-label={`Remove ${s.n}`} className="inline-flex">
            <Icon name="x-grey" />
          </button>
        </li>
      ))}
    </ul>
  );
}
