"use client";

import * as React from "react";
import { Button, Icon } from "../ui";
import { useVisibleMonths } from "./month-range";

/** Outer card of the workspace matrix screens. */
export const matrixCard = "flex flex-1 flex-col gap-6 rounded-fx-xl border border-line-200 bg-white pb-6 shadow-fx-sm";

export function MatrixBar({ title, titleId, lead, inline, children }: { inline?: boolean; title: string; titleId: string; lead?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section aria-labelledby={titleId}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4">
        <div className={inline ? "flex items-center gap-3" : "flex flex-col items-start gap-2"}>
          <h2 id={titleId} className="text-sm leading-5 font-bold text-ink-900">{title}</h2>
          {lead}
        </div>
        <div className="flex flex-wrap gap-2">{children}</div>
      </div>
    </section>
  );
}

export const ExportButton = () => (
  <Button variant="tonal" sm>
    <Icon name="download" />
    Export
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
  months,
}: {
  /** Fixed columns (e.g. events); omit for the shared month window. */
  months?: readonly string[];
  caption: string;
  rows: readonly string[];
  cell: (row: number, col: number) => React.ReactNode;
  label?: (row: number) => React.ReactNode;
}) {
  const visible = useVisibleMonths();
  const cols = months ? months.map((label, idx) => ({ label, idx })) : visible;
  return (
    <div className="overflow-x-auto">
      <table className="w-max min-w-full border-collapse text-xs leading-4 text-ink-800">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col" className={`${mth} w-36`}>Categories</th>
            {cols.map(({ label }) => (
              <th key={label} scope="col" className={`${mth} min-w-28`}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={r} className="border-b border-line-200 last:border-b-0">
              <th scope="row" className="p-2 ps-4 text-start font-medium text-ink-800">{label ? label(ri) : r}</th>
              {cols.map(({ label, idx }) => (
                <td key={label} className="p-2 align-middle">{cell(ri, idx)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
