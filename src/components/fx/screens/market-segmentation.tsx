"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Badge, Button, Icon } from "../ui";
import { WorkspacePage } from "../chrome";
import { ExportButton, MATRIX_BAR, MATRIX_TITLE, MatrixGroup, SelectChip, SKUS, SkuSplitShell, slug } from "./sku-split-parts";
import { GranularMatrix, type GranularRow } from "./granular-matrix";

/** Segment shares start as an even-ish split that adds to 100, so the sheet opens reconciled. */
const shares = (labels: string[], values: number[]) => labels.map((label, i) => ({ label, value: values[i] }));
const toRows = (prefix: string, rows: { label: string; value: number }[]): GranularRow[] =>
  rows.map((r) => ({ label: r.label, name: `${prefix}-${slug(r.label)}`, unit: "%", value: r.value, agg: "avg" }));

const GROUPS = [
  { title: "Product Type (2)", caption: "type", prefix: "type", label: "Product Type shares", rows: shares(["Retail", "Hospital"], [60, 40]) },
  { title: "Payer (3)", caption: "payer", prefix: "payer", label: "Payer shares", rows: shares(["Public", "Private or Medicare", "Medicaid"], [50, 30, 20]) },
];

const TABS = ["Product Type - Retail", "Product Type - Hospital", "Payer - Public", "Payer - Private or Medicare", "Payer - Medicaid", "Payer - Medicaid"];
const SKU_ROWS = shares(SKUS.map((s) => `${s.n} - ${s.d}`), [25, 25, 25, 25]);

function SegmentTabs({ openNewSku }: { openNewSku: () => void }) {
  const [active, setActive] = React.useState(0);
  return (
    <div className="flex flex-col gap-6 pb-6">
      <div role="tablist" aria-label="Market segments" className="flex flex-wrap items-center gap-2 px-4">
        <span className="me-2 text-xs text-ink-800">Market Segments</span>
        {TABS.map((t, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            id={`tab-${i}`}
            aria-controls={`panel-${i}`}
            aria-selected={active === i}
            onClick={() => setActive(i)}
            className={cn(
              "rounded-fx-sm px-3 py-1 text-xs leading-5 font-medium",
              active === i ? "bg-violet-100 text-violet-700" : "bg-line-200 text-ink-400 hover:text-ink-600",
            )}
          >
            {t}
          </button>
        ))}
      </div>
      {TABS.map((t, i) => (
        <section key={i} role="tabpanel" id={`panel-${i}`} aria-labelledby={`tab-${i}`} hidden={active !== i} className="mx-4 min-w-0 overflow-hidden rounded-fx-lg border border-line-200 bg-white">
          <div className={cn(MATRIX_BAR, "pb-4")}>
            <h3 className={MATRIX_TITLE}>
              {t} <Badge tone="count">3 SKUs Configured</Badge>
            </h3>
            <div className="flex flex-wrap gap-2">
              <SelectChip />
              <ExportButton />
              <Button sm onClick={openNewSku}>
                <Icon name="plus" />
                Add New SKU
              </Button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <GranularMatrix caption={`SKU shares for ${t}`} rows={toRows(`seg${i}`, SKU_ROWS)} monthCount={24} total={{ label: "SKU shares", target: 100 }} />
          </div>
        </section>
      ))}
    </div>
  );
}

export function MarketSegmentationScreen({ id }: { id: string }) {
  return (
    <WorkspacePage id={id} slug="market-segmentation">
      <SkuSplitShell
        titleId="seg-title"
        title="Market Segmentation"
        renderBody={(split, openNewSku) =>
          split === "no" ? (
            GROUPS.map((g) => (
              <MatrixGroup key={g.prefix} title={g.title} defaultOpen>
                <GranularMatrix caption={`${g.caption} shares by month`} rows={toRows(g.prefix, g.rows)} monthCount={24} total={{ label: g.label, target: 100 }} />
              </MatrixGroup>
            ))
          ) : (
            <SegmentTabs openNewSku={openNewSku} />
          )
        }
      />
    </WorkspacePage>
  );
}
