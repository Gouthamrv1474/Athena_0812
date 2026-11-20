"use client";

import * as React from "react";
import { Button, Icon } from "../ui";

/** Outer card of the workspace matrix screens. */
export const matrixCard = "flex flex-1 flex-col gap-6 rounded-fx-xl border border-line-200 bg-white pb-6 shadow-fx-sm";

export function MatrixBar({ title, titleId, lead, children }: { title: string; titleId: string; lead?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section aria-labelledby={titleId}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4">
        <div className="flex items-center gap-3">
          <h2 id={titleId} className="text-sm leading-5 font-bold text-ink-900">{title}</h2>
          {lead}
        </div>
        <div className="flex flex-wrap gap-2">{children}</div>
      </div>
    </section>
  );
}

/** "Months:" chip wrapping a native select. Uncontrolled unless `value` and `onChange` are given. */
export function MonthSelect({ options, value, onChange }: { options: readonly string[]; value?: string; onChange?: (next: string) => void }) {
  return (
    <label className="relative inline-flex h-8 cursor-pointer items-center gap-2 rounded-fx-md border border-line-200 bg-surface-hover px-3 text-xs leading-4 font-medium text-ink-600 hover:bg-line-200 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-600">
      <Icon name="calendar-blue" className="pointer-events-none" />
      <span>Months:</span>
      <select
        aria-label="Month range"
        {...(value !== undefined ? { value, onChange: (e: React.ChangeEvent<HTMLSelectElement>) => onChange?.(e.target.value) } : { defaultValue: options[0] })}
        className="cursor-pointer appearance-none bg-transparent pe-2 text-ink-800 focus-visible:outline-none"
      >
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <Icon name="chevron-grey" className="pointer-events-none" />
    </label>
  );
}

export const ExportButton = () => (
  <Button variant="tonal" sm>
    <Icon name="download" />
    Export Matrix
  </Button>
);

export const MONTHS = ["Jan 2021", "Feb 2021", "Mar 2021", "Apr 2021", "May 2021", "Jun 2021", "Jul 2021"] as const;

const mth = "border-y border-line-200 bg-surface-sunken py-4 ps-4 pe-2 text-start font-semibold text-ink-800";

/** Row-label x month matrix. `cell(rowIndex, colIndex)` renders each body cell's content; `label(rowIndex)` the row header. */
export function Matrix({
  caption,
  rows,
  cell,
  label,
}: {
  caption: string;
  rows: readonly string[];
  cell: (row: number, col: number) => React.ReactNode;
  label?: (row: number) => React.ReactNode;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[62rem] table-fixed border-collapse text-xs leading-4 text-ink-800">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col" className={`${mth} w-36`}>Categories</th>
            {MONTHS.map((m) => (
              <th key={m} scope="col" className={mth}>{m}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={r} className="border-b border-line-200 last:border-b-0">
              <th scope="row" className="p-2 ps-4 text-start font-medium text-ink-800">{label ? label(ri) : r}</th>
              {MONTHS.map((m, ci) => (
                <td key={m} className="p-2 align-middle">{cell(ri, ci)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
