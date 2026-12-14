import assert from "node:assert/strict";
import { test } from "node:test";
import { forecastWindow, lifecycleStage, missingMethodFields, validateIpDates, finalActionLabel, toSetupRole, canEditCatalog } from "./forecast-rules.ts";
import { SCOPE_FIELDS, LIFECYCLE_FIELDS, MARKET_GRANULARITY, REGION_DEFAULTS } from "./setup-fields.ts";

test("window runs from the start year to launch year + 10", () => {
  const w = forecastWindow("2022-01-01", "2032-01-01");
  assert.deepEqual([w.startYear, w.endYear, w.months], [2022, 2042, 252]);
  assert.equal(forecastWindow("2022-06-01", "2032-03-01").months, 20 * 12 + 12 - 5);
  assert.equal(forecastWindow().endYear, 2037);
});

test("life cycle is back-calculated from the launch date", () => {
  const today = new Date("2026-12-08");
  assert.deepEqual(["", "2031-01-01", "2028-01-01", "2020-01-01"].map((d) => lifecycleStage(d, today)), ["Initial", "Before L-3", "After L-3", "After L-3"]);
});

test("methodology, data source and rationale are all mandatory", () => {
  assert.deepEqual(missingMethodFields({}), ["methodology", "dataSource", "rationale"]);
  assert.deepEqual(missingMethodFields({ methodology: "x", dataSource: "SANITY", rationale: "  " }), ["rationale"]);
  assert.deepEqual(missingMethodFields({ methodology: "x", dataSource: "SANITY", rationale: "why" }), []);
});

test("IP dates need a date and both POS in 0-100, in D1 <= D2 <= D3 order", () => {
  const ok = [{ date: "2027-01-01", devPos: "90", ipPos: "80" }, { date: "2028-01-01", devPos: "85", ipPos: "70" }, { date: "2029-01-01", devPos: "100", ipPos: "0" }];
  assert.deepEqual(validateIpDates(ok), []);
  assert.equal(validateIpDates([ok[0], { ...ok[1], devPos: "120" }, ok[2]]).length, 1);
  assert.ok(validateIpDates([ok[2], ok[1], ok[0]]).some((e) => /D1 ≤ D2 ≤ D3/.test(e)));
  assert.equal(validateIpDates([ok[0], ok[1], { ...ok[2], date: "" }]).length, 1);
});

test("only CoE and co-owners add or rename", () => {
  assert.deepEqual(["owner", "co-owner", "super-admin"].map((r) => canEditCatalog(r)), [false, true, true]);
});

test("owner assigns co-owners; co-owner and super admin create the forecast; unknown role is a co-owner", () => {
  assert.deepEqual(["owner", "co-owner", "super-admin"].map((r) => finalActionLabel(r)), ["Assign co-owners", "Create forecast", "Create forecast"]);
  assert.equal(toSetupRole("nope"), "co-owner");
});

const field = (id) => [...SCOPE_FIELDS, ...LIFECYCLE_FIELDS].find((f) => f.id === id);
test("Setup fields follow the review: order, multi-selects, optional ATC, read-only life cycle", () => {
  const ids = SCOPE_FIELDS.map((f) => f.id);
  assert.ok(ids.indexOf("therapy-area") < ids.indexOf("indication") && ids.indexOf("indication") + 1 === ids.indexOf("indication-type"));
  for (const id of ["geography", "rest-of-region"]) assert.equal(field(id).kind, "multiselect");
  assert.equal(field("rest-of-region").allowCustom, true);
  assert.equal(field("geography").allowCustom, true);
  assert.ok(REGION_DEFAULTS.includes("Rest of Europe") && REGION_DEFAULTS.includes("Rest of Global"));
  assert.deepEqual(field("codes").groups.map((g) => g.max), [8, 6]);
  assert.deepEqual(field("indication-type").options, ["Rare", "Non-rare"]);
  assert.deepEqual(MARKET_GRANULARITY, ["Product type", "Payer", "Procurement", "Molecule"]);
  assert.equal(field("product-lifecycle").kind, "readonly");
  assert.equal(field("launch-type").kind, "text");
  assert.ok(!ids.includes("bulk-up") && !ids.includes("bulkup-parameter"));
  const life = LIFECYCLE_FIELDS.map((f) => f.id);
  assert.ok(life.indexOf("ip-dates") === life.indexOf("loe-date") + 1);
  assert.ok(!life.includes("development-pos") && !life.includes("ip-pos") && !life.includes("ip-key-markets"));
});

import { parseSeries, validateEvent } from "./forecast-rules.ts";
test("pasted or uploaded series: headers skipped, one value per month", () => {
  assert.deepEqual(parseSeries("Month,Volume\nJan 2026,40000\nFeb 2026,40 450"), [40000, 40450]);
  assert.deepEqual(parseSeries("1,2,3"), [1, 2, 3]);
  assert.deepEqual(parseSeries("5\r\n6\r\n"), [5, 6]);
  assert.deepEqual(parseSeries("abc"), []);
});

test("an event needs a name, start date, impact and a probability of 0-100", () => {
  const ok = { name: "Competitor entry", start: "2027-01-01", ttp: "12", impact: "-20", probability: "60" };
  assert.deepEqual(validateEvent(ok), []);
  assert.equal(validateEvent({ ...ok, name: " " }).length, 1);
  assert.equal(validateEvent({ ...ok, probability: "" }).length, 1);
  assert.equal(validateEvent({ ...ok, probability: "101" }).length, 1);
  assert.equal(validateEvent({ ...ok, probability: "0" }).length, 0);
});
