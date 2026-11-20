"use client";

import { WorkspacePage } from "../chrome";
import { DateInput, Field, SelectInput } from "../form";
import { MatrixGroup, SKUS, SkuSplitShell } from "./sku-split-parts";

// Single values (not monthly). Defaults match the Launch & Lifecycle setup page.
function LaunchFields({ prefix }: { prefix: string }) {
  const f = (k: string) => `${prefix}-${k}`;
  return (
    <div className="grid gap-6 p-4 md:grid-cols-2">
      <Field id={f("loe")} label="LoE Date"><DateInput id={f("loe")} name={f("loe")} defaultValue="2026-11-15" required /></Field>
      <Field id={f("launch")} label="Sandoz Launch Date"><DateInput id={f("launch")} name={f("launch")} defaultValue="2027-01-01" required /></Field>
      <Field id={f("ooe")} label="OoE (Order of Entry)"><SelectInput id={f("ooe")} name={f("ooe")} options={["1st", "2nd", "3rd", "4th+"]} /></Field>
      <Field id={f("comp")} label="Competition Scenario"><SelectInput id={f("comp")} name={f("comp")} options={["1", "2", "3", "4", "5", "6", "7", "8", "9", "10+"]} /></Field>
    </div>
  );
}

export function LaunchDetailsScreen({ id }: { id: string }) {
  return (
    <WorkspacePage id={id} slug="launch-details">
      <SkuSplitShell
        readOnly
        titleId="ld-title"
        title="Launch Details"
        renderBody={(split) =>
          split === "no" ? (
            <LaunchFields prefix="launch" />
          ) : (
            SKUS.map((s, i) => (
              <MatrixGroup key={s.n} title={`${s.n} - ${s.d}`} defaultOpen={i === 0}>
                <LaunchFields prefix={`launch-sku${i + 1}`} />
              </MatrixGroup>
            ))
          )
        }
      />
    </WorkspacePage>
  );
}
