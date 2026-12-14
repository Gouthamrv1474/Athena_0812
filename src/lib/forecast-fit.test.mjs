import assert from "node:assert/strict";
import { test } from "node:test";
import { rankTechniques } from "./forecast-fit.ts";
import { isSeasonal } from "./technique-profiles.ts";

const trend = Array.from({ length: 12 }, (_, i) => 40000 + 450 * i);
const seasonal = Array.from({ length: 36 }, (_, i) => 50000 + 300 * i + 8000 * Math.sin((2 * Math.PI * i) / 12));

test("a straight trend is best fitted by linear", () => {
  assert.equal(rankTechniques(trend, false).ranked[0].key, "linear");
});

test("Holt-Winters is ranked only for seasonal types with 2+ seasons, and wins on seasonal data", () => {
  assert.ok(!rankTechniques(seasonal, false).ranked.some((r) => r.key === "holt"));
  assert.equal(rankTechniques(seasonal, true).ranked[0].key, "holt");
  const short = rankTechniques(trend, true);
  assert.ok(!short.ranked.some((r) => r.key === "holt") && /months of history/.test(short.skipped.find((s) => s.key === "holt").reason));
});

test("product types: anti-infectives are seasonal, generics and biosimilars are not", () => {
  assert.deepEqual(["Generic", "Biosimilar", "Anti-infective", "x"].map(isSeasonal), [false, false, true, false]);
});
