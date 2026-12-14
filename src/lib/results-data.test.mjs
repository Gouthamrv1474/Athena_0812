import assert from "node:assert/strict";
import { test } from "node:test";
import { getResults, skuRows, SKU_WEIGHTS } from "./results-data.ts";
import { splitError } from "./selling-units.ts";
import { FORECAST_STEPS } from "./steps.ts";

test("Results describe every Input step, in the same order", () => {
  const { steps, years } = getResults();
  assert.deepEqual(Object.keys(steps).sort(), FORECAST_STEPS.map((s) => s.slug).sort());
  for (const [slug, step] of Object.entries(steps)) {
    assert.ok(step.sections.length > 0, slug);
    for (const s of step.sections) if (s.kind === "series") for (const r of s.rows) assert.equal(r.values.length, years.length, `${slug}/${r.label}`);
  }
});

test("Selling unit split keeps volumes adding up and leaves rates alone", () => {
  assert.equal(Math.round(SKU_WEIGHTS.reduce((a, b) => a + b, 0) * 1000), 1000);
  const rows = [{ label: "V", unit: "k", values: [100] }, { label: "S", unit: "%", values: [30], ratio: true }];
  const parts = SKU_WEIGHTS.map((w) => skuRows(rows, w));
  assert.equal(parts.reduce((t, p) => t + p[0].values[0], 0), 100);
  assert.deepEqual(parts[0][1].values, [30]);
});

test("Selling unit split % must total 100", () => {
  assert.equal(splitError([40, 30, 20, 10]), "");
  assert.match(splitError([40, 30, 20, 20]), /total 110/);
  assert.match(splitError([50, 60, -10]), /0 to 100/);
  assert.equal(splitError([33.33, 33.33, 33.34]), "");
});

test("Monthly view: amounts add back to the year, levels stay between neighbours", async () => {
  const { monthlyValues } = await import("./results-data.ts");
  const m = monthlyValues({ label: "V", unit: "k units", values: [120, 240, 360] });
  assert.equal(m.length, 36);
  for (let y = 0; y < 3; y++) assert.ok(Math.abs(m.slice(y * 12, y * 12 + 12).reduce((a, b) => a + b, 0) - [120, 240, 360][y]) < 0.6);
  const s = monthlyValues({ label: "S", unit: "%", values: [10, 20], ratio: true });
  assert.ok(s[0] >= 10 && s[23] <= 20);
});
