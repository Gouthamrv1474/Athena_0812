import assert from "node:assert/strict";
import { test } from "node:test";
import { SEED, typesFor, configFor, FALLBACK } from "./country-config.ts";

test("US = payer, Canada = province, Germany = channel, other Europe = retail/hospital", () => {
  assert.deepEqual(typesFor(SEED, ["US"]).defaults, ["Payer"]);
  assert.deepEqual(typesFor(SEED, ["Canada"]).defaults, ["Sub-national or Provinces"]);
  assert.deepEqual(typesFor(SEED, ["Germany"]).defaults, ["Channel"]);
  assert.deepEqual(typesFor(SEED, ["France"]).defaults, ["Product Type"]);
  assert.equal(configFor(SEED, "Atlantis"), FALLBACK);
});

test("tender is optional, and several countries combine", () => {
  const t = typesFor(SEED, ["US", "Germany"]);
  assert.deepEqual(t.defaults, ["Payer", "Channel"]);
  assert.ok(t.available.includes("Procurement") && !t.defaults.includes("Procurement"));
});
