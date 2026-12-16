"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Badge, Button, Icon, PlainButton, buttonClass } from "@/components/fx/ui";
import { CONTROL } from "@/components/fx/form";
import { Dialog } from "@/components/fx/dialog";
import { ReadOnlyContext, WorkspacePage } from "@/components/fx/chrome";
import { SELLING_UNITS, splitError, splitWeights } from "@/lib/selling-units";
import { getResults, skuRows } from "@/lib/results-data";
import { currencyFor } from "@/lib/currency";
import { getEdit, launchIndex, publishEdits, useFieldValue } from "@/lib/edit-store";
import { forecastMonths, MonthRangeChip } from "./month-range";
import { GranularMatrix, toGranularRows, type GranularRow } from "./granular-matrix";
import { setSplitPct, setSplitValue, useSplitPct } from "./sku-split-parts";
import { segmentLabels, useSegments } from "../segment-store";
import { useActiveCountry } from "../country-tabs";
import { useCountryConfigs } from "../country-config-store";
import { typesFor } from "@/lib/country-config";
import { SegmentationSection } from "./market-channel";

const METHODS = ["Cost Plus Approach", "Originator Benchmark"];
const SKUS = SELLING_UNITS;

type Row = { label: string; value: string };
const DEMAND: Row[] = [
  { label: "GX/Bio Penetration", value: "35 %" },
  { label: "Sandoz Share", value: "35 %" },
];
const revenueRows = (cur: string, method: string): Row[] => {
  const price = `${cur} / unit 1000`;
  return method === "Cost Plus Approach"
    ? [{ label: "Sandoz TPC", value: price }, { label: "GM Target (%)", value: "35 %" }]
    : [
        { label: "Originator List Price", value: price },
        { label: "List Price Discount vs Originator", value: "35 %" },
        { label: "Sandoz List to Net Discount", value: "35 %" },
        { label: "Sandoz TPC", value: price },
      ];
};
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Standard input sheet for Demand & Revenue: opens at Yearly and opens up to Monthly on demand, over the chosen month range. */
function Matrix({ prefix, rows, ver }: { prefix: string; rows: GranularRow[]; ver: number }) {
  return <GranularMatrix key={`${ver}|${rows.map((r) => r.name).join("|")}`} caption={prefix} rows={rows} monthCount={120} calendar fromLaunch />;
}

/** One block of rows: a market segment (or "All") and, with selling unit split, one selling unit. */
type Sheet = { seg: string; sku?: (typeof SKUS)[number]; prefix: string; rows: GranularRow[] };
const csvLabel = (s: Sheet, r: GranularRow) => [s.seg, s.sku?.n, r.label].filter(Boolean).join(" | ");
const nl = String.fromCharCode(10);
const download = (name: string, text: string) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
};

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

function Groups({ sheets, ver }: { sheets: Sheet[]; ver: number }) {
  return (
    <>
      {sheets.map((s) => (
        <details key={s.prefix} open className="group border-t border-line-200">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-surface-sunken px-4 py-3 text-xs leading-5 font-bold text-info-700 [&::-webkit-details-marker]:hidden">
            {s.sku!.n} - {s.sku!.d}
            <Icon name="chevron-grey" className="transition-transform duration-150 group-not-open:-rotate-90" />
          </summary>
          <div className="overflow-x-auto border-s-4 border-info-500">
            <Matrix prefix={s.prefix} rows={s.rows} ver={ver} />
          </div>
        </details>
      ))}
    </>
  );
}

/** Results: Sandoz volume (all units) split by the % saved on Add selling units. Units add back to the total. */
function UnitVolume({ chosen }: { chosen: typeof SKUS }) {
  const saved = useSplitPct();
  const { years, steps } = React.useMemo(() => getResults(), []);
  const total = steps.demand.sections.flatMap((x) => (x.kind === "series" ? x.rows : [])).find((r) => r.label === "Sandoz volume");
  if (!total) return null;
  const w = splitWeights(saved);
  const th = "border border-line-200 bg-surface-sunken px-3 py-2 text-start font-semibold", td = "border border-line-200 px-3 py-2 tabular-nums";
  return (
    <section aria-label="Sandoz volume by selling unit" className="flex flex-col gap-2 rounded-fx-xl border border-line-200 bg-white p-4 shadow-fx-sm">
      <h2 className="text-sm leading-5 font-bold text-ink-900">Sandoz volume by selling unit <span className="text-xs font-normal text-ink-500">({total.unit}, split applied after Sandoz volume)</span></h2>
      <div className="overflow-x-auto">
        <table className="w-max min-w-full border-collapse text-xs text-ink-800">
          <thead><tr><th scope="col" className={th}>Selling unit</th><th scope="col" className={th}>Split</th>{years.map((y) => <th key={y} scope="col" className={th}>{y}</th>)}</tr></thead>
          <tbody>
            {chosen.map((k) => { const i = SKUS.indexOf(k); return (
              <tr key={k.n}><th scope="row" className={cn(td, "text-start font-medium")}>{k.n} <span className="font-normal text-ink-500">{k.d}</span></th><td className={td}>{saved[i]} %</td>{skuRows([total], w[i])[0].values.map((v, j) => <td key={years[j]} className={td}>{v.toLocaleString("en-US")}</td>)}</tr>
            ); })}
            <tr><th scope="row" className={cn(td, "text-start font-bold")}>Total</th><td className={td}>{chosen.reduce((t, k) => t + saved[SKUS.indexOf(k)], 0)} %</td>{years.map((y, j) => <td key={y} className={cn(td, "font-bold")}>{chosen.reduce((t, k) => t + skuRows([total], w[SKUS.indexOf(k)])[0].values[j], 0).toLocaleString("en-US", { maximumFractionDigits: 1 })}</td>)}</tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}

function SkuChips({ skus, onRemove }: { skus: typeof SKUS; onRemove: (n: string) => void }) {
  return (
    <ul aria-label="Selected selling unit portfolio" className="flex flex-wrap gap-2">
      {skus.map((s) => (
        <li key={s.n} className="inline-flex items-center gap-2 rounded-fx-md border border-brand-border bg-brand-25 px-3 py-1 text-xs leading-5 text-ink-800">
          <strong className="border-e border-line-300 pe-2 font-bold">{s.n}</strong> {s.d}
          <button type="button" aria-label={`Remove ${s.n}`} className="inline-flex" onClick={() => onRemove(s.n)}>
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

/** Each page keeps its own selling units. Market segments come from the Setup selection for the active country, so Demand and Revenue always match. */
const ADDED: Record<"demand" | "revenue", { skus: string[] }> = { demand: { skus: [] }, revenue: { skus: [] } };
function EstimationScreen({ id, kind }: { id: string; kind: "demand" | "revenue" }) {
  const seg = useSegments();
  const [method, setMethod] = React.useState(METHODS[1]); // Originator Benchmark is the default
  const [added, setAdded] = React.useState(ADDED[kind]);
  const update = (p: Partial<typeof added>) => setAdded((a) => (ADDED[kind] = { ...a, ...p }));
  const chosen = SKUS.filter((k) => added.skus.includes(k.n));
  const withSkus = chosen.length > 0;
  const [draft, setDraft] = React.useState<string[]>([]);
  // Split % per selected selling unit, applied after the Sandoz volume. Changing the selection restarts from an even split.
  const saved = useSplitPct();
  const [pct, setPct] = React.useState<Record<string, string>>({});
  const evenPct = (names: string[]) => Object.fromEntries(names.map((n, i) => [n, String(i === 0 ? 100 - Math.floor(100 / names.length) * (names.length - 1) : Math.floor(100 / names.length))]));
  const pickUnits = (names: string[]) => { setDraft(names); setPct(evenPct(names)); };
  const pctError = splitError(draft.map((n) => Number(pct[n] ?? "")));
  const [query, setQuery] = React.useState("");
  const isRev = kind === "revenue";
  const country = useActiveCountry();
  const cfg = typesFor(useCountryConfigs(), [country]);
  const demandTypes = seg.types[country] ?? cfg.defaults;
  const extraTypes = seg.extra?.[country] ?? [];
  const segList = segmentLabels(seg, isRev ? [...demandTypes, ...extraTypes] : demandTypes);
  const title = isRev ? "Price Inputs" : "Demand Estimation";
  const prefix = isRev ? "rev" : "dem";
  const cur = currencyFor(useFieldValue("geography", "Canada"));
  const metrics = isRev ? revenueRows(cur, method) : DEMAND;
  // Hierarchy: market segment, then selling unit, then the metrics.
  const sheets: Sheet[] = (segList.length ? segList : [""]).flatMap((seg) =>
    (withSkus ? chosen : [undefined]).map((sku) => {
      const prefixOf = [prefix, slug(country), ...(seg || sku ? [seg && slug(seg), sku && slug(sku.n)].filter(Boolean) : ["all"])].join("-");
      return { seg, sku, prefix: prefixOf, rows: toGranularRows(prefixOf, metrics) };
    }),
  );
  const [ver, setVer] = React.useState(0);
  const [note, setNote] = React.useState("");
  const lo = launchIndex(), months = forecastMonths().slice(lo); // Demand and Revenue start at the Sandoz launch date
  const allRows = sheets.flatMap((s) => s.rows.map((r) => ({ s, r })));
  const valuesOf = (r: GranularRow) => getEdit(r.name)?.values.slice(lo) ?? months.map(() => r.value);
  const toCsv = (withData: boolean) => ["Row," + months.join(","), ...allRows.map(({ s, r }) => [`"${csvLabel(s, r)}"`, ...(withData ? valuesOf(r) : months.map(() => r.value))].join(","))].join(nl);
  const upload = async (file: File) => {
    const found = new Map(allRows.map(({ s, r }) => [csvLabel(s, r).toLowerCase(), r]));
    const edits: Record<string, { values: number[]; base: number }> = {};
    (await file.text()).split(/\r?\n/).slice(1).forEach((line) => {
      const m = line.match(/^"?([^",]*)"?,(.*)$/);
      const row = m && found.get(m[1].trim().toLowerCase());
      if (!row) return;
      const nums = m[2].split(",").map((c) => (c.trim() === "" ? NaN : Number(c)));
      edits[row.name] = { base: row.value, values: [...(getEdit(row.name)?.values.slice(0, lo) ?? Array(lo).fill(row.value)), ...months.map((_, i) => (Number.isFinite(nums[i]) && nums[i] >= 0 ? nums[i] : valuesOf(row)[i]))] };
    });
    const n = Object.keys(edits).length;
    if (n) { publishEdits(edits); setVer((v) => v + 1); }
    setNote(n ? `Loaded ${n} row${n > 1 ? "s" : ""} from ${file.name}.` : "No matching rows found. Download the template and keep its first column unchanged.");
  };
  const [open, setOpen] = React.useState(true);
  const segs = [...new Set(sheets.map((x) => x.seg))];
  const [segTab, setSegTab] = React.useState("");
  const curSeg = segs.includes(segTab) ? segTab : segs[0];
  const [dialog, setDialog] = React.useState<null | "sku" | "segment" | "extra">(null);
  const [pending, setPending] = React.useState<string | null>(null);
  const close = () => setDialog(null);

  const readOnly = React.useContext(ReadOnlyContext);
  return (
    <WorkspacePage id={id} slug={kind}>
      {!readOnly && <aside aria-label="Add selling units and market segmentation" className="flex flex-col gap-4 rounded-fx-lg border border-brand-border bg-brand-50 px-[17px] py-[17px]">
        {[
          { h: "Do you want to split by market segment?", p: segList.length ? `${country}: ${segList.length} segments (${demandTypes.join(" > ")}). Each metric is split by these segments${isRev ? ", as set on Demand Estimation" + (extraTypes.length ? `, plus extra hierarchy: ${extraTypes.join(" > ")}.` : ".") : "."}` : "Add, edit and select the market segments (Product Type, Payer, Procurement and more). Each metric is then split by segment.", b: segList.length ? "Edit Market Segmentation" : "Add Market Segmentation", d: "segment" as const },
          { h: "Do you want to split by market segment?", p: extraTypes.length ? `${country}: extra levels ${extraTypes.join(" > ")} are added below the Demand hierarchy. They are not shown on Demand Estimation.` : "Add more hierarchy levels (for example Procurement or Molecule) to split revenue further. These are used on Revenue Estimation only and are not shown on Demand Estimation.", b: extraTypes.length ? "Edit extra hierarchy" : "Add extra hierarchy", d: "extra" as const },
          { h: "Do you want selling unit split?", p: "Selling unit split allows aggregated demand volume to be calculated based on individual selling unit product pack sizes. Add selling units to proceed with selling unit-level estimation.", b: withSkus ? "Edit selling units" : "Add selling units", d: "sku" as const },
        ].filter((x) => (isRev ? x.d !== "segment" : x.d !== "extra")).map((x) => (
          <div key={x.d} className="flex flex-wrap items-center gap-3.5">
            <span className="flex size-9 flex-none items-center justify-center"><Icon name="callout-archive" /></span>
            <div className="flex min-w-48 flex-1 flex-col gap-1">
              <h2 className="text-xs leading-4 font-bold text-brand-800">{x.h}</h2>
              <p className="text-xs leading-[19.5px] text-ink-600">{x.p}</p>
            </div>
            <Button sm className="ms-auto" onClick={() => { if (x.d === "sku") { setDraft(added.skus); setPct(added.skus.length ? Object.fromEntries(SKUS.filter((k) => added.skus.includes(k.n)).map((k) => [k.n, String(saved[SKUS.indexOf(k)])])) : {}); setQuery(""); } setDialog(x.d); }}>{x.b}</Button>
            {x.d === "sku" && withSkus && <Button variant="secondary" sm onClick={() => { update({ skus: [] }); setSplitValue("no"); }}>Reset selling units</Button>}
          </div>
        ))}
      </aside>}

      <section aria-label={title} className="flex min-w-0 flex-col gap-6 overflow-hidden rounded-fx-xl border border-line-200 bg-white shadow-fx-sm">
        <div className={BAR}>
          <div className="flex items-center gap-3">
            <h2 className={TITLE}>{title}</h2>
            {withSkus && <Badge tone="count">{chosen.length} selling units configured</Badge>}
            {isRev && <MethodChip value={method} onChange={setPending} />}
          </div>
          <div className={ACTIONS}>
            <MonthRangeChip fromLaunch />
            <Button variant="tonal" sm onClick={() => download(`${kind}-export.csv`, toCsv(true))}><Icon name="download" />Export</Button>
            <label className={cn(buttonClass("tonal", true), "cursor-pointer")}>
              <Icon name="download" />Upload CSV
              <input type="file" accept=".csv,.txt,text/csv" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} />
            </label>
            <Button variant="tonal" sm onClick={() => download(`${kind}-template.csv`, toCsv(false))}><Icon name="download" />Download template</Button>
            <CollapseBtn title={title} open={open} onToggle={() => setOpen((o) => !o)} />
          </div>
        </div>
        {open && (
          <>
            <p className={cn(HINT, "px-4")} role="status">{note || "Edit here, paste a row of values from Excel into any cell, or upload a CSV."}</p>
            {sheets.some((x) => x.seg) || withSkus ? (
              <>
              {segs.length > 1 && (
                <div role="tablist" aria-label="Market segment" className="mx-4 flex w-fit max-w-full gap-1 overflow-x-auto rounded-fx-sm bg-surface-hover p-1">
                  {segs.map((g) => (
                    <button key={g} type="button" role="tab" aria-selected={curSeg === g} onClick={() => setSegTab(g)}
                      className={cn("rounded-fx-sm px-3 py-1.5 text-xs whitespace-nowrap text-ink-500", curSeg === g && "bg-white font-semibold text-ink-900 shadow-fx-xs")}>{g}</button>
                  ))}
                </div>
              )}
              {segs.filter((g) => g === curSeg).map((seg) => {
                const own = sheets.filter((x) => x.seg === seg);
                return (
                  <div key={seg} className="flex flex-col border-t border-line-200 first:border-t-0">
                    {seg && (
                      <div className="flex items-center gap-3 px-4 pt-4 pb-2">
                        <h3 className="text-sm leading-5 font-bold text-ink-900">{seg}</h3>
                        {withSkus && <Badge tone="count">{chosen.length} selling units configured</Badge>}
                      </div>
                    )}
                    {withSkus ? <Groups sheets={own} ver={ver} /> : <div className="overflow-x-auto"><Matrix prefix={own[0].prefix} rows={own[0].rows} ver={ver} /></div>}
                  </div>
                );
              })}
              </>
            ) : (
              <div className="overflow-x-auto"><Matrix prefix={sheets[0].prefix} rows={sheets[0].rows} ver={ver} /></div>
            )}
          </>
        )}
      </section>

      {readOnly && kind === "demand" && withSkus && <UnitVolume chosen={chosen} />}

      <Dialog
        open={dialog === "sku"}
        onClose={close}
        title="Add selling units"
        footer={
          <>
            <Button variant="secondary" onClick={close}>Cancel</Button>
            <Button variant="dark" disabled={!draft.length || !!pctError} onClick={() => { setSplitValue("yes"); setSplitPct(SKUS.map((k) => (draft.includes(k.n) ? Number(pct[k.n]) : 0))); update({ skus: draft }); close(); }}>Update Calculation <Icon name="check" /></Button>
          </>
        }
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base leading-6 font-bold text-ink-900">Selling unit Selection</h3>
          <button type="button" className={LINK_BTN} onClick={() => pickUnits(draft.length === SKUS.length ? [] : SKUS.map((k) => k.n))}>
            {draft.length === SKUS.length ? "Clear All" : `Select All (${SKUS.length})`}
          </button>
        </div>
        <SearchField id="f-add-sku" lg placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} label={<label htmlFor="f-add-sku" className="sr-only">Search selling units</label>} />
        <ul className="flex flex-col gap-1">
          {SKUS.filter((k) => `${k.n} ${k.d}`.toLowerCase().includes(query.toLowerCase())).map((k) => (
            <li key={k.n}>
              <label className="flex cursor-pointer items-center gap-2 rounded-fx-md px-2 py-1.5 text-xs text-ink-800 hover:bg-surface-hover">
                <input type="checkbox" className="accent-brand-600" checked={draft.includes(k.n)} onChange={() => pickUnits(draft.includes(k.n) ? draft.filter((x) => x !== k.n) : [...draft, k.n])} />
                <strong>{k.n}</strong> {k.d}
              </label>
            </li>
          ))}
        </ul>
        <p className={HINT}>Selected selling unit portfolio ({draft.length}):</p>
        <SkuChips skus={SKUS.filter((k) => draft.includes(k.n))} onRemove={(n) => pickUnits(draft.filter((x) => x !== n))} />
        {draft.length > 0 && (
          <>
            <h3 className="text-xs leading-4 font-bold text-accent-800">Split % per selling unit (applied after Sandoz volume)</h3>
            <ul className="flex flex-col gap-2">
              {SKUS.filter((k) => draft.includes(k.n)).map((k) => (
                <li key={k.n} className="flex items-center gap-3 text-xs text-ink-800">
                  <label htmlFor={`f-pct-${slug(k.n)}`} className="w-48">{k.n} <span className="text-ink-500">· {k.d}</span></label>
                  <input id={`f-pct-${slug(k.n)}`} type="number" min={0} max={100} step="any" value={pct[k.n] ?? ""} onChange={(e) => setPct({ ...pct, [k.n]: e.target.value })} className={cn(CONTROL, "w-24")} /> %
                </li>
              ))}
            </ul>
            <p role="status" className={cn(HINT, pctError ? "text-req" : "text-success-700")}>{pctError || "Total 100 %"}</p>
          </>
        )}
      </Dialog>

      <Dialog
        open={dialog === "segment"}
        onClose={close}
        title="Add Market Segmentation"
        className="w-[min(40rem,calc(100%-2rem))]"
        footer={<Button variant="dark" onClick={close}>Update {title} <Icon name="check" /></Button>}
      >
        <SegmentationSection />
      </Dialog>

      <Dialog
        open={dialog === "extra"}
        onClose={close}
        title="Add extra hierarchy (Revenue only)"
        className="w-[min(40rem,calc(100%-2rem))]"
        footer={<Button variant="dark" onClick={close}>Update {title} <Icon name="check" /></Button>}
      >
        <SegmentationSection extra />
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
