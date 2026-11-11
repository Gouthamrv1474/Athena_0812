"use client";

import { WorkspacePage } from "../chrome";
import { MatrixGroup, MatrixTable, SKUS, SkuSplitShell, type MatrixRow } from "./sku-split-parts";

const ROWS: MatrixRow[] = [
  { label: "LoE Date", kind: "date", value: "2021-01-30" },
  { label: "Sandoz Launch Date", value: "35 %" },
  { label: "OoE", value: "35 %" },
  { label: "Competition Scenario", value: "35 %" },
];

export function LaunchDetailsScreen({ id }: { id: string }) {
  return (
    <WorkspacePage id={id} slug="launch-details">
      <SkuSplitShell
        titleId="ld-title"
        title="Launch Details"
        renderBody={(split) =>
          split === "no" ? (
            <div className="overflow-x-auto">
              <MatrixTable caption="launch" first="Categories" prefix="launch" rows={ROWS} />
            </div>
          ) : (
            SKUS.map((s, i) => (
              <MatrixGroup key={s.n} title={`${s.n} - ${s.d}`} defaultOpen={i === 0}>
                <MatrixTable caption={`launch-sku${i + 1}`} first="Categories" prefix={`launch-sku${i + 1}`} rows={ROWS} />
              </MatrixGroup>
            ))
          )
        }
      />
    </WorkspacePage>
  );
}
