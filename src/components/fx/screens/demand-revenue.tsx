"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Badge, Button, CellInput, Icon, PlainButton } from "@/components/fx/ui";
import { CONTROL, SelectInput } from "@/components/fx/form";
import { Dialog } from "@/components/fx/dialog";
import { WorkspacePage } from "@/components/fx/chrome";

const MONTHS = ["Jan 2021", "Feb 2021", "Mar 2021", "Apr 2021", "May 2021", "Jun 2021", "Jul 2021"];
const RANGES = ["2026 – 2033", "2026 – 2030", "2026 – 2028"];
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
const REVENUE: Row[] = [
  { label: "Sandoz TPC", value: "$ 1000" },
  { label: "GM Target (%)", value: "35 %" },
];
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function Matrix({ prefix, rows }: { prefix: string; rows: Row[] }) {
  return (
    <table className="w-full min-w-[62rem] table-fixed border-collapse text-xs leading-4 text-ink-800">
      <caption className="sr-only">{prefix}</caption>
      <thead>
        <tr>
          <th scope="col" className="w-36 border-y border-line-200 bg-surface-sunken py-4 ps-4 pe-2 text-start font-semibold text-ink-800">Categories</th>
          {MONTHS.map((m) => (
            <th key={m} scope="col" className="border-y border-line-200 bg-surface-sunken py-4 ps-4 pe-2 text-start font-semibold text-ink-800">{m}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label} className="border-b border-line-200 last:border-b-0">
            <th scope="row" className="py-2 ps-4 pe-2 text-start font-medium text-ink-800">{r.label}</th>
            {MONTHS.map((m, i) => (
              <td key={m} className="p-2">
                <CellInput type="text" name={`${prefix}-${slug(r.label)}-${i + 1}`} defaultValue={r.value} aria-label={`${r.label} ${m}`} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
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

function RangeChip() {
  return (
    <SelectChip>
      <Icon name="calendar-blue" className="pointer-events-none" />
      <span>Months:</span>
      <select aria-label="Month range" defaultValue={RANGES[0]} className={CHIP_SELECT}>
        {RANGES.map((r) => <option key={r}>{r}</option>)}
      </select>
    </SelectChip>
  );
}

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
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-surface-sunken px-4 py-3 text-xs leading-5 font-bold text-info-500 [&::-webkit-details-marker]:hidden">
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

const SECTION_LABEL = "mb-1.5 text-xs leading-4 font-bold tracking-[0.05em] text-accent-800 uppercase";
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

const Req = () => <span aria-hidden className="text-req">*</span>;

export function DemandRevenueScreen({ id }: { id: string }) {
  const [split, setSplit] = React.useState<"yes" | "no">("no"); // applied view
  const [draftSplit, setDraftSplit] = React.useState<"yes" | "no">("no");
  const [tab, setTab] = React.useState(0);
  const [open, setOpen] = React.useState<Record<string, boolean>>({ d1: true, r1: true, d2: true, r2: true });
  const [dialog, setDialog] = React.useState<null | "config" | "sku" | "new-sku">(null);
  const [method, setMethod] = React.useState(METHODS[0]);
  const [pending, setPending] = React.useState<string | null>(null);

  const toggle = (k: string) => setOpen((o) => ({ ...o, [k]: !o[k] }));
  const close = () => setDialog(null);
  const card = "min-w-0 overflow-hidden rounded-fx-xl border border-line-200 bg-white shadow-fx-sm flex flex-col gap-6";

  return (
    <WorkspacePage id={id} slug="demand-revenue">
      {split === "no" && (
        <>
          <aside aria-labelledby="split-title" className="flex flex-wrap items-center gap-3.5 rounded-fx-lg border border-brand-border bg-brand-50 px-[17px] pb-[17px] pt-[25px]">
            <span className="flex size-9 flex-none items-center justify-center">
              <Icon name="callout-archive" />
            </span>
            <div className="flex min-w-48 flex-1 flex-col gap-2">
              <h2 id="split-title" className="text-xs leading-4 font-bold text-brand-800">Do you want SKU Split?</h2>
              <p className="text-xs leading-[19.5px] text-ink-600">
                SKU Split allows aggregated demand volume to be calculated based on individual SKU product pack sizes. Add SKU splits to proceed with SKU-level demand estimation.
              </p>
            </div>
            <Button sm className="ms-auto" onClick={() => setDialog("sku")}>Add SKU Split</Button>
          </aside>

          <section aria-label="Demand Estimation" className={card}>
            <div className={BAR}>
              <div className="flex items-center gap-3">
                <h2 className={TITLE}>Demand Estimation</h2>
                <Button variant="tonal" sm aria-haspopup="dialog" onClick={() => { setDraftSplit(split); setDialog("config"); }}>
                  SKU Split <Icon name="chevron-grey" />
                </Button>
              </div>
              <div className={ACTIONS}>
                <RangeChip />
                <ExportBtn />
                <CollapseBtn title="Demand Estimation" open={open.d1} onToggle={() => toggle("d1")} />
              </div>
            </div>
            {open.d1 && (
              <div className="overflow-x-auto">
                <Matrix prefix="dem-all" rows={DEMAND} />
              </div>
            )}
          </section>

          <section aria-label="Revenue Estimation" className={card}>
            <div className={BAR}>
              <div className="flex items-center gap-3">
                <h2 className={TITLE}>Revenue Estimation</h2>
                <MethodChip value={method} onChange={setPending} />
              </div>
              <div className={ACTIONS}>
                <RangeChip />
                <ExportBtn />
                <CollapseBtn title="Revenue Estimation" open={open.r1} onToggle={() => toggle("r1")} />
              </div>
            </div>
            {open.r1 && (
              <div className="overflow-x-auto">
                <Matrix prefix="rev-all" rows={REVENUE} />
              </div>
            )}
          </section>
        </>
      )}

      {split === "yes" && (
        <div className="flex min-w-0 flex-col gap-4">
          <div role="tablist" aria-label="Estimation modules" className="flex flex-wrap items-center gap-2 px-4">
            <span className="me-2 text-xs text-ink-800">Categories</span>
            {["Demand Estimation", "Revenue Estimation"].map((t, i) => (
              <button
                key={t}
                type="button"
                role="tab"
                id={`dr-tab-${i}`}
                aria-controls={`dr-panel-${i}`}
                aria-selected={tab === i}
                onClick={() => setTab(i)}
                className={cn("rounded-fx-sm bg-line-200 px-3 py-1 text-xs leading-5 font-medium text-ink-400 hover:text-ink-600", tab === i && "bg-violet-100 text-violet-700 hover:text-violet-700")}
              >
                {t}
              </button>
            ))}
          </div>
          {[
            { t: "Demand Estimation", key: "d2", prefix: "dem", rows: DEMAND },
            { t: "Revenue Estimation", key: "r2", prefix: "rev", rows: REVENUE },
          ].map((p, i) => (
            <section key={p.key} role="tabpanel" id={`dr-panel-${i}`} aria-labelledby={`dr-tab-${i}`} hidden={tab !== i} className="mx-4 min-w-0 overflow-hidden rounded-fx-lg border border-line-200 bg-white">
              <div className={cn(BAR, "pb-4")}>
                <div className="flex items-center gap-3">
                  <h3 className={TITLE}>{p.t}</h3>
                  <Badge tone="count">4 SKUs Configured</Badge>
                  {i === 1 && <MethodChip value={method} onChange={setPending} />}
                </div>
                <div className={ACTIONS}>
                  <RangeChip />
                  <ExportBtn />
                  <Button sm onClick={() => setDialog("new-sku")}>
                    <Icon name="plus" />Add New SKU
                  </Button>
                  <CollapseBtn title={p.t} open={open[p.key]} onToggle={() => toggle(p.key)} />
                </div>
              </div>
              {open[p.key] && <Groups prefix={p.prefix} rows={p.rows} />}
            </section>
          ))}
        </div>
      )}

      <Dialog
        open={dialog === "config"}
        onClose={close}
        title="Configuration"
        footer={
          <>
            <Button variant="secondary" onClick={close}>Cancel</Button>
            <Button variant="dark" onClick={() => { setSplit(draftSplit); close(); }}>
              Save Configuration &amp; Proceed <Icon name="check" />
            </Button>
          </>
        }
      >
        <div>
          <h3 className={SECTION_LABEL}>Module Settings 1</h3>
          <p className="text-lg leading-[26px] font-bold text-ink-900">Demand Estimation</p>
        </div>
        <div className="flex flex-col gap-3 rounded-fx-lg border border-line-200 bg-surface-sunken p-4">
          <div className="flex items-center justify-between gap-3">
            <h4 id="q-split" className="text-sm leading-5 font-bold text-ink-900">Do you want SKU Split?</h4>
            <span className="text-[11px] italic text-ink-400">Mandatory</span>
          </div>
          <fieldset aria-labelledby="q-split" className="grid grid-cols-2 gap-3 border-0 p-0">
            {([
              ["yes", "Yes", "Enabled", "bg-success-bg text-success-700"],
              ["no", "No", "Selected", "bg-brand-100 text-brand-600"],
            ] as const).map(([v, label, badge, tone]) => (
              <label
                key={v}
                className="group flex cursor-pointer items-center gap-2 rounded-fx-md border border-line-200 bg-surface-sunken p-3 text-xs text-ink-400 has-[:checked]:border-2 has-[:checked]:border-brand-900 has-[:checked]:bg-white has-[:checked]:font-bold has-[:checked]:text-ink-900 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-600"
              >
                <input type="radio" name="split" value={v} checked={draftSplit === v} onChange={() => setDraftSplit(v)} className="m-0 accent-brand-600" /> {label}
                <span className={cn("ms-auto hidden rounded-fx-sm px-2 text-[10px] leading-4 font-semibold group-has-[:checked]:inline-block", tone)}>{badge}</span>
              </label>
            ))}
          </fieldset>
          {draftSplit === "no" && <p className={HINT}>Aggregated demand volume will be computed without dis-aggregating individual product pack sizes.</p>}
        </div>
        {draftSplit === "yes" && (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="f-cfg-sku" className={cn(SECTION_LABEL, "mb-0")}>Select SKU&apos;s</label>
              <button type="button" className={LINK_BTN}>Select All (4)</button>
            </div>
            <div className="relative flex">
              <input id="f-cfg-sku" type="text" defaultValue="SKU" className={cn(CONTROL, "ps-10")} />
              <Icon name="search" className="pointer-events-none absolute inset-y-0 start-3 my-auto" />
            </div>
            <p className={HINT}>Selected SKU Portfolio (4):</p>
            <SkuChips />
          </div>
        )}
        <hr className="my-2 border-0 border-t border-line-200" />
        <div>
          <h3 className={SECTION_LABEL}>Module Settings 2</h3>
          <p className="text-lg leading-[26px] font-bold text-ink-900">Price Input</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="f-price-method" className="text-xs leading-4 font-bold text-ink-900">
            Select Methodology <Req />
          </label>
          <div className="relative flex">
            <SelectInput id="f-price-method" options={["Originator / Cost Plus", "Cost Plus", "Originator"]} defaultValue="Originator / Cost Plus" className="h-[41px] text-sm text-ink-900" />
          </div>
          <p className={HINT}>Cost benchmarked relative to original innovator brand with manufacturing delta.</p>
        </div>
      </Dialog>

      <Dialog
        open={dialog === "sku"}
        onClose={close}
        title="Add SKU Split"
        footer={
          <>
            <Button variant="secondary" onClick={close}>Cancel</Button>
            <Button variant="dark" onClick={close}>Update Calculation <Icon name="check" /></Button>
          </>
        }
      >
        <h3 className={SECTION_LABEL}>SKU Selection</h3>
        <SearchField
          id="f-new-sku"
          placeholder="Search"
          label={
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="f-new-sku" className="text-xs leading-4 font-bold text-ink-900">New SKU&apos;s <Req /></label>
              <button type="button" className={LINK_BTN}>No Selection</button>
            </div>
          }
        >
          <p className={HINT}>Add SKU splits to proceed with SKU-level demand estimation.</p>
        </SearchField>
        <p className={HINT}>Selected SKU Portfolio (4):</p>
        <SkuChips />
      </Dialog>

      <Dialog
        open={dialog === "new-sku"}
        onClose={close}
        title="Add New SKU"
        footer={
          <>
            <Button variant="secondary" onClick={close}>Cancel</Button>
            <Button variant="dark" onClick={close}>Update Calculation <Icon name="check" /></Button>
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
