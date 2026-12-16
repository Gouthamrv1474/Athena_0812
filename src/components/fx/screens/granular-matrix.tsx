"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { aggregate, buildPeriods, expandedFor, spread, visibleColumns, type Agg, type PeriodNode } from "@/lib/granularity";
import { parseSeries } from "@/lib/forecast-rules";
import { currentWindow, getEdit, publishEdits } from "@/lib/edit-store";
import { Dialog } from "../dialog";
import { Button, CellInput } from "../ui";
import { useMonthWindow } from "./month-range";

/** `agg` says how a summary is made from months: `avg` for rates and prices (the default), `sum` for volumes. */
export type GranularRow = { label: string; name: string; unit: string; value: number; agg?: Agg };
/** Rows that must add up (segment shares add to 100). The total is derived and checked in every column. */
export type GranularTotal = { label: string; target: number };

const slugOf = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Turns display rows such as "90 %", "$ 1000" or "365 days" into numeric rows with their unit, ready for the sheet. */
export function toGranularRows(prefix: string, rows: readonly { label: string; value: string }[], agg: Agg = "avg"): GranularRow[] {
  return rows.map((r) => {
    const m = r.value.match(/^\s*([^\d.-]*)\s*(-?[\d.]+)\s*(.*)$/);
    return { label: r.label, name: `${prefix}-${slugOf(r.label)}`, unit: m ? (m[1].trim() || m[3].trim()) : "", value: m ? Number(m[2]) : 0, agg };
  });
}

type Level = "year" | "month";
const LEVELS: { id: Level; label: string }[] = [
  { id: "year", label: "Yearly" },
  { id: "month", label: "Monthly" },
];

const mth = "border-y border-line-200 bg-surface-sunken py-3 px-2 text-start font-semibold text-ink-800";
const round = (n: number) => Math.round(n * 10) / 10;
const PAGE = 10;
const YEARS = 12;
const isPct = (unit: string) => unit.includes("%");
/** Big non-percentage values read as 1.2K / 3.4M / 5B; the raw number shows while editing. */
const compact = (n: number) => {
  const a = Math.abs(n), [d, x] = a >= 1e9 ? [1e9, "B"] : a >= 1e6 ? [1e6, "M"] : a >= 1e3 ? [1e3, "K"] : [1, ""];
  return `${Math.round((n / d) * 100) / 100}${x}`;
};
/** Accepts 1200, 1,2 and 1.2K / 3M / 5B. */
const parseNum = (t: string) => {
  const m = t.trim().replace(/\s/g, "").match(/^(-?[\d.,]+)([kmb])?$/i);
  return m ? Number(m[1].replace(",", ".")) * ({ k: 1e3, m: 1e6, b: 1e9 }[(m[2] ?? "").toLowerCase()] ?? 1) : NaN;
};

type Pending = { row: number; node: PeriodNode; target: number };

/**
 * The standard input sheet with progressive granularity over time. It opens at the summary (yearly) and the user opens
 * a year into months only where detail is needed.
 * Months are the source of truth: every summary cell is the average of its months, so opening, closing and
 * reconciling never lose or invent a value. Editing a summary spreads the change over its months.
 *
 * With `calendar`, the sheet covers the whole forecast window (setup start date to launch + 10 years) and shows the months chosen with
 * the month-range chip. Every month of the window is kept, so narrowing or widening the range never loses an edit.
 * Without it, the sheet covers `monthCount` months from January 2026.
 */
export function GranularMatrix({ caption, rows, monthCount, total, calendar, fromLaunch }: { caption: string; rows: readonly GranularRow[]; monthCount: number; total?: GranularTotal; calendar?: boolean; fromLaunch?: boolean }) {
  const win = useMonthWindow(fromLaunch);
  const capacity = calendar ? currentWindow().months : monthCount;
  const offset = calendar ? win.start : 0;
  const count = calendar ? win.count : monthCount;
  const periods = React.useMemo(() => (calendar ? buildPeriods(count, win.startYear, win.startMonth) : buildPeriods(count)), [calendar, count, win.startYear, win.startMonth]);
  const seed = React.useCallback((r: number, n: number) => Array.from({ length: n }, () => rows[r].value), [rows]);
  // Start from the shared store so edits survive leaving the page (and show up on Results).
  const [values, setValues] = React.useState<number[][]>(() => rows.map((_, r) => (calendar && getEdit(rows[r].name)?.values.length === capacity && getEdit(rows[r].name)?.values) || seed(r, capacity)));
  const [edited, setEdited] = React.useState<boolean[][]>(() => values.map((row, r) => row.map((v) => v !== rows[r].value)));
  React.useEffect(() => {
    if (calendar) publishEdits(Object.fromEntries(rows.map((row, r) => [row.name, { values: values[r], base: row.value }])));
  }, [calendar, rows, values]);
  const [expanded, setExpanded] = React.useState<ReadonlySet<string>>(new Set());
  const [drafts, setDrafts] = React.useState<Record<string, string>>({});
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [pending, setPending] = React.useState<Pending | null>(null);
  const [announce, setAnnounce] = React.useState("");
  const [page, setPage] = React.useState(0);

  // A different month range keeps what was typed for the months that remain and closes the open years.
  const windowKey = `${capacity}:${offset}:${count}`;
  const [lastWindow, setLastWindow] = React.useState(windowKey);
  if (lastWindow !== windowKey) {
    setLastWindow(windowKey);
    setValues((v) => v.map((row, r) => Array.from({ length: capacity }, (_, i) => row[i] ?? rows[r].value)));
    setEdited((e) => e.map((row) => Array.from({ length: capacity }, (_, i) => row[i] ?? false)));
    setExpanded(new Set());
    setDrafts({});
    setPage(0);
  }

  // Monthly shows months only (no yearly total columns); opening a single year from Yearly goes back to the mixed view.
  const [monthly, setMonthly] = React.useState(false);
  // Monthly pages 10 months at a time; Yearly pages 12 years at a time (an opened year keeps its months beside it).
  const allCols = visibleColumns(periods, expanded).filter((c) => !monthly || c.level === "month");
  const size = monthly ? PAGE : YEARS;
  const items = monthly ? allCols : periods;
  const pages = Math.max(1, Math.ceil(items.length / size));
  const at = Math.min(page, pages - 1);
  const columns = monthly ? allCols.slice(at * size, at * size + size) : visibleColumns(periods.slice(at * size, at * size + size), expanded);
  const level: Level = monthly || columns.some((c) => c.level === "month") ? "month" : "year";
  const cellKey = (r: number, n: PeriodNode) => `${r}|${n.key}`;
  const valueOf = (r: number, n: PeriodNode) => round(aggregate(n.months.map((m) => values[r][offset + m] ?? rows[r].value), rows[r].agg ?? "avg"));
  const totalOf = (n: PeriodNode) => round(rows.reduce((sum, _, r) => sum + valueOf(r, n), 0));
  const offColumns = total ? columns.filter((n) => Math.abs(totalOf(n) - total.target) > 0.05) : [];

  const toggle = (key: string) => { setMonthly(false); setExpanded((s) => { const n = new Set(s); if (n.has(key)) n.delete(key); else n.add(key); return n; }); };
  const hiddenEdits = (() => {
    const shown = new Set(columns.filter((c) => c.level === "month").flatMap((c) => c.months));
    let n = 0;
    edited.forEach((row) => row.forEach((e, g) => { if (e && g >= offset && g < offset + count && !shown.has(g - offset)) n += 1; }));
    return n;
  })();
  const totalEdits = edited.reduce((s, row) => s + row.filter(Boolean).length, 0);

  const apply = (r: number, n: PeriodNode, target: number, how: "spread" | "overwrite") => {
    setValues((v) => v.map((row, ri) => {
      if (ri !== r) return row;
      const next = [...row];
      const current = n.months.map((m) => row[offset + m]);
      const out = how === "overwrite" ? current.map(() => target) : spread(current, target, rows[r].agg ?? "avg");
      n.months.forEach((m, i) => { next[offset + m] = round(out[i]); });
      return next;
    }));
    // Months set by a summary are derived from it; only a value typed into a month counts as an edit.
    if (how === "overwrite") setEdited((e) => e.map((row, ri) => (ri === r ? row.map((x, m) => (n.months.includes(m - offset) ? false : x)) : row)));
    setAnnounce(`${rows[r].label} for ${n.label} is now ${target} ${rows[r].unit}, spread over ${n.months.length} month${n.months.length > 1 ? "s" : ""}.`);
  };

  const commit = (r: number, n: PeriodNode) => {
    const key = cellKey(r, n);
    const draft = drafts[key];
    if (draft === undefined) return;
    const target = parseNum(draft);
    const clear = () => setDrafts((d) => { const x = { ...d }; delete x[key]; return x; });
    if (draft.trim() === "" || !Number.isFinite(target) || target < 0) {
      setErrors((e) => ({ ...e, [key]: `${rows[r].label} for ${n.label} must be a number of 0 or more, for example ${rows[r].value}.` }));
      return;
    }
    setErrors((e) => { const x = { ...e }; delete x[key]; return x; });
    clear();
    if (target === valueOf(r, n)) return;
    if (n.level === "month") {
      setValues((v) => v.map((row, ri) => (ri === r ? row.map((x, m) => (m === offset + n.months[0] ? target : x)) : row)));
      setEdited((e) => e.map((row, ri) => (ri === r ? row.map((x, m) => (m === offset + n.months[0] ? true : x)) : row)));
      setAnnounce(`${rows[r].label} for ${n.label} is now ${target} ${rows[r].unit}. The totals above it have updated.`);
      return;
    }
    if (n.months.some((m) => edited[r][offset + m])) setPending({ row: r, node: n, target });
    else apply(r, n, target, "spread");
  };

  // Excel-style paste: fills the cell and the ones after it in the same row (months, or years when only years are shown).
  const paste = (e: React.ClipboardEvent<HTMLInputElement>, r: number, from: number) => {
    const nums = parseSeries(e.clipboardData.getData("text"));
    if (nums.length < 2) return;
    e.preventDefault();
    const next = [...values[r]], hit = [...edited[r]];
    nums.slice(0, columns.length - from).forEach((n, k) => {
      const node = columns[from + k];
      const out = node.level === "month" ? [n] : spread(node.months.map((m) => next[offset + m]), n, rows[r].agg ?? "avg");
      node.months.forEach((m, i) => { next[offset + m] = round(out[i]); if (node.level === "month") hit[offset + m] = true; });
    });
    setValues((v) => v.map((row, ri) => (ri === r ? next : row)));
    setEdited((x) => x.map((row, ri) => (ri === r ? hit : row)));
    setAnnounce(`Pasted ${Math.min(nums.length, columns.length - from)} values into ${rows[r].label} from ${columns[from].label}.`);
  };

  const reset = () => {
    setValues(rows.map((_, r) => seed(r, capacity)));
    setEdited(rows.map(() => Array(capacity).fill(false)));
    setDrafts({});
    setErrors({});
    setAnnounce("All edits were reset to the loaded values.");
  };

  const errorList = Object.entries(errors);
  return (
    <div className="space-y-3 px-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Level of detail over time" className="inline-flex rounded-fx-sm bg-surface-hover p-1">
          {LEVELS.map((l) => (
            <button
              key={l.id}
              type="button"
              aria-pressed={level === l.id}
              onClick={() => { setMonthly(l.id === "month"); setPage(0); setExpanded(expandedFor(periods, l.id)); }}
              className={cn("rounded-fx-sm px-3 py-1 text-xs text-ink-500", level === l.id ? "bg-white font-semibold text-ink-900 shadow-fx-xs" : "hover:text-ink-900")}
            >
              {l.label}
            </button>
          ))}
        </div>
        {pages > 1 && (
          <div className="flex items-center gap-2 text-xs text-ink-600">
            <Button variant="tonal" sm disabled={at === 0} onClick={() => setPage(at - 1)} aria-label={`Previous ${size} ${monthly ? "months" : "years"}`}>‹</Button>
            <span aria-live="polite">{(monthly ? columns : columns.filter((c) => c.level === "year"))[0]?.label} – {(monthly ? columns : columns.filter((c) => c.level === "year")).at(-1)?.label} ({items.length} {monthly ? "months" : "years"})</span>
            <Button variant="tonal" sm disabled={at >= pages - 1} onClick={() => setPage(at + 1)} aria-label={`Next ${size} ${monthly ? "months" : "years"}`}>›</Button>
          </div>
        )}
        <p className="text-xs leading-4 text-ink-500">Opens at the summary. Open a year only where you need the detail. You can also paste a row of values from Excel into any cell.</p>
      </div>

      <details className="rounded-fx-md border border-line-200 bg-surface-sunken px-3 py-2 text-xs leading-5 text-ink-700">
        <summary className="cursor-pointer font-semibold text-ink-900">Progressive granularity: how this sheet works</summary>
        <ul className="mt-2 list-disc space-y-1 ps-4">
          <li><span className="font-semibold">Start at the summary.</span> The sheet opens with one column per year. Select ▸ on a year to see its months. Yearly and Monthly open every column at that level at once.</li>
          <li><span className="font-semibold">Summaries come from the months.</span> Each summary is calculated from the months under it, so closing a year never loses an edit and the totals always agree.</li>
          <li><span className="font-semibold">Edit at any level.</span> Typing into a summary spreads the change over its months in proportion. If some months were edited by hand you are asked whether to spread in proportion or set every month to the value.</li>
          <li><span className="font-semibold">Edits stay visible.</span> Edited months are outlined, even when their year is closed. Reset edits returns every value to the loaded one. The month range you choose above only decides which months are shown.</li>
        </ul>
      </details>

      {errorList.length > 0 && (
        <div role="alert" className="rounded-fx-md border border-danger-border bg-danger-bg px-3 py-2 text-xs leading-4 text-danger-text">
          <p className="font-semibold">{errorList.length === 1 ? "One value was not saved." : `${errorList.length} values were not saved.`} Correct {errorList.length === 1 ? "it" : "them"} and leave the cell again.</p>
          <ul className="mt-1 list-disc ps-4">{errorList.map(([k, m]) => <li key={k}>{m}</li>)}</ul>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] border-collapse text-xs leading-4 text-ink-800">
          <caption className="sr-only">{caption}. Each summary column is made from the months under it.</caption>
          <thead>
            <tr>
              <th scope="col" className={`${mth} w-40 ps-4`}>Categories</th>
              {columns.map((n) => (
                <th key={n.key} scope="col" className={cn(mth, n.level === "month" && "font-medium")}>
                  {n.children.length > 0 ? (
                    <button
                      type="button"
                      aria-expanded={expanded.has(n.key)}
                      aria-label={`${n.label}, ${expanded.has(n.key) ? "open. Close to hide" : "closed. Open to show"} its months`}
                      onClick={() => toggle(n.key)}
                      className="inline-flex items-center gap-1 font-semibold hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-600"
                    >
                      <span aria-hidden="true">{expanded.has(n.key) ? "▾" : "▸"}</span>
                      {n.label}
                    </button>
                  ) : (
                    n.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={row.name} className="border-b border-line-200 last:border-b-0">
                <th scope="row" className="p-2 ps-4 text-start font-medium text-ink-800">{row.label}<span className="block text-[11px] font-normal text-ink-400">{row.unit}</span></th>
                {columns.map((n) => {
                  const key = cellKey(r, n);
                  const derived = n.level !== "month";
                  const isEdited = n.months.some((m) => edited[r][offset + m]);
                  const err = errors[key];
                  return (
                    <td key={n.key} className="p-1.5 align-top">
                      <CellInput
                        inputMode="decimal"
                        name={`${row.name}-${n.key}`}
                        value={drafts[key] ?? (isPct(row.unit) ? String(valueOf(r, n)) : compact(valueOf(r, n)))}
                        onFocus={() => setDrafts((d) => (key in d ? d : { ...d, [key]: String(valueOf(r, n)) }))}
                        aria-label={`${row.label} (${row.unit}), ${n.label}${derived ? `, ${(row.agg ?? "avg") === "sum" ? "total" : "average"} of ${n.months.length} month${n.months.length > 1 ? "s" : ""}` : ""}`}
                        aria-invalid={err ? true : undefined}
                        onChange={(e) => setDrafts((d) => ({ ...d, [key]: e.target.value }))}
                        onBlur={() => commit(r, n)}
                        onPaste={(e) => paste(e, r, columns.indexOf(n))}
                        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLInputElement).blur(); } if (e.key === "Escape") setDrafts((d) => { const x = { ...d }; delete x[key]; return x; }); }}
                        className={cn(derived && "font-semibold", isEdited && "border-brand-600 ring-1 ring-brand-600", err && "border-danger-border ring-1 ring-danger-border")}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
            {total && (
              <tr className="border-t-2 border-line-300 bg-surface-sunken">
                <th scope="row" className="p-2 ps-4 text-start font-semibold text-ink-900">{total.label}<span className="block text-[11px] font-normal text-ink-400">must add to {total.target}</span></th>
                {columns.map((n) => {
                  const off = Math.abs(totalOf(n) - total.target) > 0.05;
                  return (
                    <td key={n.key} className="p-1.5 align-top">
                      <span aria-label={`${total.label}, ${n.label}: ${totalOf(n)}. ${off ? `Not ${total.target}.` : "Correct."}`} className={cn("flex h-8 items-center gap-1 rounded-fx-sm px-2 font-semibold", off ? "bg-danger-bg text-danger-text" : "bg-success-bg text-success-700")}>
                        <span aria-hidden="true">{off ? "⚠" : "✓"}</span>
                        {totalOf(n)}
                      </span>
                    </td>
                  );
                })}
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {total && offColumns.length > 0 && (
        <div role="alert" className="rounded-fx-md border border-danger-border bg-danger-bg px-3 py-2 text-xs leading-4 text-danger-text">
          <p className="font-semibold">{total.label} do not add to {total.target} in {offColumns.length === 1 ? offColumns[0].label : `${offColumns.length} columns, starting with ${offColumns[0].label}`}.</p>
          <p>It adds to {totalOf(offColumns[0])}. Change one of the rows above so the total is {total.target}.</p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs leading-4 text-ink-600">
        <p>
          {hiddenEdits > 0
            ? `${hiddenEdits} edited month value${hiddenEdits > 1 ? "s are" : " is"} hidden in closed columns. The totals include ${hiddenEdits > 1 ? "them" : "it"}.`
            : totalEdits > 0 ? `${totalEdits} month value${totalEdits > 1 ? "s were" : " was"} edited. Outlined cells show where.` : "Summary and detail always agree: each summary is made from its months."}
        </p>
        {totalEdits > 0 && <Button variant="tonal" sm onClick={reset}>Reset edits</Button>}
      </div>
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>

      <Dialog
        open={pending !== null}
        onClose={() => setPending(null)}
        title="Change the summary?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPending(null)}>Cancel</Button>
            <Button variant="tonal" onClick={() => { if (pending) apply(pending.row, pending.node, pending.target, "overwrite"); setPending(null); }}>Set every month to this value</Button>
            <Button onClick={() => { if (pending) apply(pending.row, pending.node, pending.target, "spread"); setPending(null); }}>Spread in proportion</Button>
          </>
        }
      >
        {pending && (
          <p className="text-sm leading-5 text-ink-700">
            Some months in {pending.node.label} were edited by hand. {rows[pending.row].label} now averages {valueOf(pending.row, pending.node)} {rows[pending.row].unit}; you entered {pending.target}.
            Spread in proportion keeps the shape of your edits. Setting every month replaces them.
          </p>
        )}
      </Dialog>
    </div>
  );
}
