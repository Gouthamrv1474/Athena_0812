"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Badge, Button, Icon, PlainButton } from "@/components/fx/ui";
import { CONTROL } from "@/components/fx/form";
import { Dialog } from "@/components/fx/dialog";
import { WorkspacePage } from "@/components/fx/chrome";
import { currencyFor } from "@/lib/currency";
import { useFieldValue } from "@/lib/edit-store";
import { MonthRangeChip } from "./month-range";
import { GranularMatrix, toGranularRows } from "./granular-matrix";
import { setSplitValue } from "./sku-split-parts";
import { segKey, useSegments } from "../segment-store";
import { SegmentationSection } from "./market-channel";

const METHODS = ["Cost Plus Approach", "Originator Benchmark", "Market Price Parity"];
const SKUS = [
  { n: "SKU 1", d: "10mg Oral" },
  { n: "SKU 2", d: "25mg Vial" },
  { n: "SKU 3", d: "50mg Prefilled" },
  { n: "SKU 4", d: "100mg Infusion" },
];

type Row = { label: string; value: string };
const DEMAND: Row[] = [
  { label: "GX/Bio Penetration", value: "35 %" },
  { label: "Sandoz Share", value: "35 %" },
];
const revenueRows = (cur: string): Row[] => [
  { label: "Sandoz TPC", value: `${cur} / unit 1000` },
  { label: "GM Target (%)", value: "35 %" },
];
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Standard input sheet for Demand & Revenue: opens at Yearly and opens up to Monthly on demand, over the chosen month range. */
function Matrix({ prefix, rows }: { prefix: string; rows: Row[] }) {
  const granular = React.useMemo(() => toGranularRows(prefix, rows), [prefix, rows]);
  return <GranularMatrix key={rows.map((r) => r.label).join("|")} caption={prefix} rows={granular} monthCount={120} calendar />;
}

function SelectChip({ children, label, className }: { children: React.ReactNode; label?: string; className?: string }) {
  return (
    <label className={cn("relative inline-flex h-8 cursor-pointer items-center gap-2 rounded-fx-md border border-line-200 bg-surface-hover px-3 text-xs font-medium text-ink-600 hover:bg-line-200 focus-within:outline-2 focus-within:outline-brand-600", className)}>
      {label && <span className="sr-only">{label}</span>}
      {children}
      <Icon name="chevron-grey" className="pointer-events-none" />
    </label>
  );
}
const CHIP_SELECT = "cursor-pointer appearance-none border-0 bg-transparent pe-2 text-ink-800 focus-visible:outline-none";

function MethodChip({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <SelectChip label="Revenue methodology">
      <select value={value} onChange={(e) => onChange(e.target.value)} className={CHIP_SELECT}>
        {METHODS.map((m) => <option key={m}>{m}</option>)}
      </select>
    </SelectChip>
  );
}

function CollapseBtn({ title, open, onToggle }: { title: string; open: boolean; onToggle: () => void }) {
  return (
    <PlainButton onClick={onToggle} aria-expanded={open} aria-label={`Collapse ${title}`}>
      <Icon name="chevron-grey" className={cn("transition-transform duration-150", !open && "rotate-180")} />
    </PlainButton>
  );
}

const TITLE = "text-sm leading-5 font-bold text-ink-900";
const BAR = "flex flex-wrap items-center justify-between gap-3 px-4 pt-4";
const ACTIONS = "flex flex-wrap gap-2";

function ExportBtn() {
  return (
    <Button variant="tonal" sm>
      <Icon name="download" />Export Matrix
    </Button>
  );
}

function Groups({ prefix, rows }: { prefix: string; rows: Row[] }) {
  return (
    <>
      {SKUS.map((s, i) => (
        <details key={s.n} open={i === 0} className="group border-t border-line-200">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-surface-sunken px-4 py-3 text-xs leading-5 font-bold text-info-700 [&::-webkit-details-marker]:hidden">
            {s.n} - {s.d}
            <Icon name="chevron-grey" className="transition-transform duration-150 group-not-open:-rotate-90" />
          </summary>
          <div className="overflow-x-auto border-s-4 border-info-500">
            <Matrix prefix={`${prefix}-${slug(s.n)}`} rows={rows} />
          </div>
        </details>
      ))}
    </>
  );
}

function SkuChips() {
  return (
    <ul aria-label="Selected SKU portfolio" className="flex flex-wrap gap-2">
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

const HINT = "text-[11px] leading-4 text-ink-500";
const LINK_BTN = "p-0 text-xs font-medium text-brand-600 hover:underline";

function SearchField({ id, label, lg, children, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { id: string; label?: React.ReactNode; lg?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      {label}
      <div className="relative flex">
        <input id={id} type="text" className={cn(CONTROL, "ps-10 pe-10", lg && "h-[41px] text-sm text-ink-900")} {...props} />
        <Icon name="search" className="pointer-events-none absolute inset-y-0 start-3 my-auto" />
        {props.defaultValue === undefined && <Icon name="chevron-down" className="pointer-events-none absolute inset-y-0 end-2 my-auto" />}
      </div>
      {children}
    </div>
  );
}

/** Each page keeps its own SKUs and segments (Demand and Revenue are separate); nothing shows until it is added. */
const ADDED: Record<"demand" | "revenue", { skus: boolean; segs: string[] }> = { demand: { skus: false, segs: [] }, revenue: { skus: false, segs: [] } };
/** One row per metric and segment: "GX/Bio Penetration Retail", "GX/Bio Penetration Hospital", ... */
const bySegment = (rows: Row[], segs: string[]) => (segs.length ? rows.flatMap((r) => segs.map((s) => ({ ...r, label: `${r.label} ${s}` }))) : rows);

function EstimationScreen({ id, kind }: { id: string; kind: "demand" | "revenue" }) {
  const seg = useSegments();
  const [added, setAdded] = React.useState(ADDED[kind]);
  const update = (p: Partial<typeof added>) => setAdded((a) => (ADDED[kind] = { ...a, ...p }));
  const withSkus = added.skus;
  // Ticked segments from the picker: the sub-category name, or the category itself when it has none.
  const ticked = () => seg.groups.flatMap((g) => (g.leaves.length ? g.leaves.filter((l) => seg.checked.includes(segKey(g.name, l))) : seg.checked.includes(g.name) ? [g.name] : []));
  const isRev = kind === "revenue";
  const title = isRev ? "Price Inputs" : "Demand Estimation";
  const prefix = isRev ? "rev" : "dem";
  const cur = currencyFor(useFieldValue("geography", "Canada"));
  const rows = bySegment(isRev ? revenueRows(cur) : DEMAND, added.segs);
  const [open, setOpen] = React.useState(true);
  const [dialog, setDialog] = React.useState<null | "sku" | "segment">(null);
  const [method, setMethod] = React.useState(METHODS[1]); // Originator Benchmark is the default
  const [pending, setPending] = React.useState<string | null>(null);
  const close = () => setDialog(null);

  return (
    <WorkspacePage id={id} slug={kind}>
      <aside aria-label="Add SKUs and market segmentation" className="flex flex-col gap-4 rounded-fx-lg border border-brand-border bg-brand-50 px-[17px] py-[17px]">
        {[
          { h: "Do you want to split by market segment?", p: added.segs.length ? `Added: ${added.segs.join(", ")}. Each metric is split by these segments.` : "Add, edit and select the market segments (Product Type, Payer, Procurement and more). Each metric is then split by segment.", b: added.segs.length ? "Edit Market Segmentation" : "Add Market Segmentation", d: "segment" as const },
          { h: "Do you want SKU Split?", p: "SKU Split allows aggregated demand volume to be calculated based on individual SKU product pack sizes. Add SKUs to proceed with SKU-level estimation.", b: withSkus ? "Edit SKUs" : "Add SKUs", d: "sku" as const },
        ].map((x) => (
          <div key={x.d} className="flex flex-wrap items-center gap-3.5">
            <span className="flex size-9 flex-none items-center justify-center"><Icon name="callout-archive" /></span>
            <div className="flex min-w-48 flex-1 flex-col gap-1">
              <h2 className="text-xs leading-4 font-bold text-brand-800">{x.h}</h2>
              <p className="text-xs leading-[19.5px] text-ink-600">{x.p}</p>
            </div>
            <Button sm className="ms-auto" onClick={() => setDialog(x.d)}>{x.b}</Button>
          </div>
        ))}
      </aside>

      <section aria-label={title} className="flex min-w-0 flex-col gap-6 overflow-hidden rounded-fx-xl border border-line-200 bg-white shadow-fx-sm">
        <div className={BAR}>
          <div className="flex items-center gap-3">
            <h2 className={TITLE}>{title}</h2>
            {withSkus && <Badge tone="count">{SKUS.length} SKUs Configured</Badge>}
            {isRev && <MethodChip value={method} onChange={setPending} />}
          </div>
          <div className={ACTIONS}>
            <MonthRangeChip />
            <ExportBtn />
            <CollapseBtn title={title} open={open} onToggle={() => setOpen((o) => !o)} />
          </div>
        </div>
        {open && (!withSkus ? (
          <div className="overflow-x-auto">
            <Matrix prefix={`${prefix}-all`} rows={rows} />
          </div>
        ) : (
          <Groups prefix={prefix} rows={rows} />
        ))}
      </section>

      <Dialog
        open={dialog === "sku"}
        onClose={close}
        title="Add SKUs"
        footer={
          <>
            <Button variant="secondary" onClick={close}>Cancel</Button>
            <Button variant="dark" onClick={() => { setSplitValue("yes"); update({ skus: true }); close(); }}>Update Calculation <Icon name="check" /></Button>
          </>
        }
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base leading-6 font-bold text-ink-900">SKU Selection</h3>
          <button type="button" className={LINK_BTN}>Select All (4)</button>
        </div>
        <SearchField id="f-add-sku" lg placeholder="Search" label={<label htmlFor="f-add-sku" className="sr-only">Search SKUs</label>} />
        <p className={HINT}>Selected SKU Portfolio (4):</p>
        <SkuChips />
      </Dialog>

      <Dialog
        open={dialog === "segment"}
        onClose={close}
        title="Add Market Segmentation"
        className="w-[min(40rem,calc(100%-2rem))]"
        footer={<Button variant="dark" onClick={() => { update({ segs: ticked() }); close(); }}>Add to {title} <Icon name="check" /></Button>}
      >
        <SegmentationSection />
      </Dialog>

      <Dialog
        danger
        open={pending !== null}
        onClose={() => setPending(null)}
        title="Warning"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPending(null)}>Cancel</Button>
            <Button
              variant="dark"
              onClick={() => {
                if (pending) setMethod(pending);
                setPending(null);
              }}
            >
              Proceed Anyways <Icon name="arrow-right" />
            </Button>
          </>
        }
      >
        <p>Changing the methodology type will restart the calculation from the beginning.</p>
      </Dialog>
    </WorkspacePage>
  );
}

export const DemandScreen = ({ id }: { id: string }) => <EstimationScreen id={id} kind="demand" />;
export const RevenueScreen = ({ id }: { id: string }) => <EstimationScreen id={id} kind="revenue" />;
