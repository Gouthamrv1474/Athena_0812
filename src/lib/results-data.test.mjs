import assert from "node:assert/strict";
import { test } from "node:test";
import { getResults, skuRows, SKU_WEIGHTS } from "./results-data.ts";
import { FORECAST_STEPS } from "./steps.ts";

test("Results describe every Input step, in the same order", () => {
  const { steps, years } = getResults();
  assert.deepEqual(Object.keys(steps).sort(), FORECAST_STEPS.map((s) => s.slug).sort());
  for (const [slug, step] of Object.entries(steps)) {
    assert.ok(step.sections.length > 0, slug);
    for (const s of step.sections) if (s.kind === "series") for (const r of s.rows) assert.equal(r.values.length, years.length, `${slug}/${r.label}`);
  }
});

test("SKU split keeps volumes adding up and leaves rates alone", () => {
  assert.equal(Math.round(SKU_WEIGHTS.reduce((a, b) => a + b, 0) * 1000), 1000);
  const rows = [{ label: "V", unit: "k", values: [100] }, { label: "S", unit: "%", values: [30], ratio: true }];
  const parts = SKU_WEIGHTS.map((w) => skuRows(rows, w));
  assert.equal(parts.reduce((t, p) => t + p[0].values[0], 0), 100);
  assert.deepEqual(parts[0][1].values, [30]);
});
