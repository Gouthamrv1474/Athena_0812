"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Badge, Button, Icon } from "../ui";
import { MonthRangeChip } from "./month-range";
import { WorkspacePage } from "../chrome";
import { segKey, useSegments } from "../segment-store";
import { evenShares, ExportButton, MATRIX_BAR, MATRIX_TITLE, MatrixGroup, SKUS, SkuSplitShell } from "./sku-split-parts";
import { GranularMatrix, toGranularRows } from "./granular-matrix";

const SKU_ROWS = evenShares(SKUS.map((s) => `${s.n} - ${s.d}`));

/** Segment shares as a sheet that opens at Annual and opens up to Quarterly and Monthly. The key restarts it when the rows change. */
function SharesSheet({ caption, prefix, rows, label }: { caption: string; prefix: string; rows: { label: string; value: string }[]; label: string }) {
  return <GranularMatrix key={rows.map((x) => x.label).join("|")} caption={caption} rows={toGranularRows(prefix, rows)} monthCount={120} calendar total={{ label, target: 100 }} />;
}

function SegmentTabs({ openNewSku, tabs: TABS }: { openNewSku: () => void; tabs: string[] }) {
  const [picked, setActive] = React.useState(0);
  const active = Math.min(picked, TABS.length - 1); // segments can be removed on the setup page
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
              <MonthRangeChip />
              <ExportButton />
              <Button sm onClick={openNewSku}>
                <Icon name="plus" />
                Add New SKU
              </Button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <SharesSheet caption={`SKU shares for ${t}`} prefix={`seg${i}`} rows={SKU_ROWS} label="SKU shares" />
          </div>
        </section>
      ))}
    </div>
  );
}

/** Selected segments from the Market & Channel setup page (including custom categories). */
function useSelectedSegments() {
  const { groups, checked } = useSegments();
  const on = new Set(checked);
  const rows = groups
    .map((g) => ({ g, leaves: g.leaves.length ? g.leaves.filter((l) => on.has(segKey(g.name, l))) : on.has(g.name) ? [g.name] : [] }))
    .filter((x) => x.leaves.length);
  return {
    groups: rows.map(({ g, leaves }, i) => ({ title: `${g.name} (${leaves.length})`, caption: `${g.name} shares by month`, prefix: `seg-group-${i}`, label: `${g.name} shares`, rows: evenShares(leaves) })),
    tabs: rows.flatMap(({ g, leaves }) => leaves.map((l) => (g.leaves.length ? segKey(g.name, l) : l))),
  };
}

export function MarketSegmentationScreen({ id }: { id: string }) {
  const { groups: GROUPS, tabs } = useSelectedSegments();
  return (
    <WorkspacePage id={id} slug="market-segmentation">
      <SkuSplitShell
        titleId="seg-title"
        title="Market Segmentation"
        renderBody={(split, openNewSku) =>
          split === "no" ? (
            GROUPS.map((g) => (
              <MatrixGroup key={g.prefix} title={g.title} defaultOpen>
                <SharesSheet caption={g.caption} prefix={g.prefix} rows={g.rows} label={g.label} />
              </MatrixGroup>
            ))
          ) : (
            <SegmentTabs openNewSku={openNewSku} tabs={tabs} />
          )
        }
      />
    </WorkspacePage>
  );
}
