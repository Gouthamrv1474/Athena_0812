import assert from "node:assert/strict";
import { test } from "node:test";
import {
  REVIEW_FORECASTS, REVIEW_STEPS, REVIEW_USERS, MONTHS_2026_2027, buildTables, initialReviewVersions, replayTable, editStatuses, tableEdits, periodRange,
  recordEdit, recordStructuralChange, submitReviewVersion, decideItem, decideReviewVersion, createReviewIteration, versionLabels, derivedFromVersion,
  versionState, versionTables, inactiveEditedTables, decisionItems, structuralNature,
} from "./review-model.ts";
import { WORKSPACE_STEPS } from "./steps.ts";
import { baseSetup, setupRows, SETUP_FIELDS, SETUP_PAGES } from "./setup-config.ts";

const version = (id) => initialReviewVersions().find((item) => item.id === id);
const U3 = "sdz-ustekinumab:v3", U2 = "sdz-ustekinumab:v2";
const [mariana, pedro] = REVIEW_USERS;
const at = "2026-11-05T09:00:00.000Z";
const owner = (forecastId) => ({ id: "owner", name: REVIEW_FORECASTS.find((item) => item.id === forecastId).owner, specialty: "Approver", stage: "owner" });
const structural = (page, kind, subject, after, extra = {}) => ({ page, kind, subject, after, reason: "Because.", ...extra });

test("Review steps are the Forecast Workspace steps, in the Forecast order", () => {
  assert.deepEqual(REVIEW_STEPS.map((step) => step.label), WORKSPACE_STEPS.map((step) => step.label));
  assert.deepEqual(REVIEW_STEPS.map((step) => step.label), ["Market Estimation", "Market Events", "Market Segmentation", "Launch Details", "Demand & Revenue Estimation"]);
  const steps = buildTables(baseSetup()).map((table) => table.step);
  assert.deepEqual(steps, [...steps].sort((a, b) => REVIEW_STEPS.findIndex((s) => s.slug === a) - REVIEW_STEPS.findIndex((s) => s.slug === b)));
});

test("the Setup comparison covers every field of the four Setup pages", () => {
  assert.deepEqual(SETUP_PAGES.map((page) => page.label), ["Scope Configuration", "Launch & Lifecycle Configuration", "Volume and SKU Details", "Market & Channel Segmentation"]);
  assert.equal(setupRows("scope", baseSetup()).length, 17);
  assert.equal(setupRows("launch-lifecycle", baseSetup()).length, 8);
  assert.equal(SETUP_FIELDS.find((field) => field.id === "molecule").value, "Semaglutide");
  assert.ok(setupRows("market-channel", baseSetup()).every((row) => row.status === "unchanged"));
});

test("tables show the Forecast pages' rows and the complete period range", () => {
  const tables = buildTables(baseSetup());
  const estimation = tables.find((table) => table.id === "market-estimation");
  assert.deepEqual(estimation.rows.map((row) => row.label), ["Dx Rate", "Tx Rate", "Eligibility %", "Dosage (In Mg)", "DoT (# of days)", "Compliance (%)"]);
  assert.equal(estimation.columns.length, 24);
  assert.deepEqual([estimation.columns[0], estimation.columns.at(-1)], ["Jan 2026", "Dec 2027"]);
  assert.ok(tables.every((table) => table.rows.every((row) => row.base.length === table.columns.length)));
  assert.deepEqual(tables.find((table) => table.id === "market-events").rows.map((row) => row.label), ["Event Name", "Start Date", "TTP", "Impact"]);
  assert.deepEqual(tables.filter((table) => table.step === "market-segmentation").map((table) => table.rows.map((row) => row.label)), [["Retail", "Hospital"], ["Public", "Private", "Medicare", "Medicaid"]]);
  assert.deepEqual(tables.find((table) => table.id === "launch").rows.map((row) => row.label), ["LoE Date", "Sandoz Launch Date", "OoE", "Competition Scenario"]);
  assert.deepEqual(tables.find((table) => table.id === "demand").rows.map((row) => row.label), ["GX/Bio Penetration", "Sandoz Share"]);
  assert.deepEqual(tables.find((table) => table.id.startsWith("revenue")).rows.map((row) => row.label), ["Sandoz TPC", "GM Target (%)"]);
});

test("configuration selections decide which tables exist", () => {
  const draft = version(U2);
  // Segmentation tables follow the options ticked in Setup.
  const v3 = versionTables(version(U3));
  assert.ok(!v3.find((table) => table.id === "seg-payer").rows.some((row) => row.label === "Medicaid"));
  assert.ok(v3.some((table) => table.id === "seg-procurement"));
  // Volume methodology replaces the epidemiology inputs with Custom YOY Growth.
  const volume = recordStructuralChange(draft, structural("market-estimation", "config-changed", "Market Estimation methodology", "Volume", { fieldId: "methodology" }), mariana, at);
  const tables = versionTables(volume);
  assert.deepEqual(tables.find((table) => table.id === "market-estimation").rows.map((row) => row.label), ["Custom YOY Growth (%)"]);
  assert.equal(tables.find((table) => table.id === "market-estimation").columns.length, 8);
  // SKU Split uses the SKUs configured in Setup.
  const split = recordStructuralChange(draft, structural("demand-revenue", "config-changed", "SKU Split", "Yes", { fieldId: "sku-split" }), mariana, at);
  const launch = versionTables(split).filter((table) => table.step === "launch-details");
  assert.deepEqual(launch.map((table) => table.title), baseSetup().skus.map((sku) => `Launch Details: ${sku.pack}`));
  assert.throws(() => recordStructuralChange(draft, structural("demand-revenue", "config-changed", "SKU Split", "Maybe", { fieldId: "sku-split" }), mariana, at), /not an option/);
});

test("edits are replayed oldest first: the latest edit is the current value and earlier edits stay", () => {
  const latest = version(U3);
  const table = versionTables(latest).find((item) => item.id === "market-estimation");
  const history = tableEdits(latest.edits, "market-estimation").filter((edit) => edit.rowId === "dx-rate" && edit.cells.length === 6);
  assert.deepEqual(history.map((edit) => [edit.by, edit.cells[0].before, edit.cells[0].after]), [["Mariana Costa", "90 %", "88 %"], ["Pedro Alves", "88 %", "86 %"], ["Sofia Martins", "86 %", "85 %"]]);
  const row = replayTable(table, latest.edits).find((item) => item.id === "dx-rate");
  // Mar to Apr 2026 was edited again afterwards by a separate edit: it holds 83 %, and those two cells have four edits.
  assert.deepEqual([0, 1, 4, 5].map((i) => [row.cells[i].current, row.cells[i].edits, row.cells[i].base]), Array(4).fill(["85 %", 3, "90 %"]));
  assert.deepEqual([2, 3].map((i) => [row.cells[i].current, row.cells[i].edits]), [["83 %", 4], ["83 %", 4]]);
  assert.equal(row.cells[6].current, "90 %");
  // The result does not depend on the order edits are stored in.
  assert.equal(replayTable(table, [...latest.edits].reverse()).find((item) => item.id === "dx-rate").cells[0].current, "85 %");
  const status = editStatuses(latest.edits, "market-estimation");
  assert.deepEqual(history.map((edit) => status.get(edit.id).status), ["superseded", "superseded", "partly-superseded"]);
  const spring = tableEdits(latest.edits, "market-estimation").find((edit) => edit.rowId === "dx-rate" && edit.cells.length === 2);
  assert.deepEqual(spring.cells.map((cell) => cell.period), ["Mar 2026", "Apr 2026"]);
  assert.equal(status.get(spring.id).status, "current");
});

test("a later edit to some periods only partly supersedes an earlier one", () => {
  const latest = version(U3);
  const compliance = tableEdits(latest.edits, "market-estimation").filter((edit) => edit.rowId === "compliance");
  assert.equal(compliance.length, 2);
  const status = editStatuses(latest.edits, "market-estimation");
  assert.equal(status.get(compliance[0].id).status, "partly-superseded");
  assert.equal(periodRange(status.get(compliance[0].id).replaced, MONTHS_2026_2027), "Jul 2026–Dec 2026");
  assert.equal(status.get(compliance[1].id).status, "current");
  const row = replayTable(versionTables(latest).find((item) => item.id === "market-estimation"), latest.edits).find((item) => item.id === "compliance");
  assert.deepEqual([row.cells[0].current, row.cells[5].current, row.cells[6].current, row.cells[12].current], ["85 %", "85 %", "83 %", "90 %"]);
});

test("recordEdit appends an event with the real previous value, person, time and rationale, including repeat edits", () => {
  const draft = version(U2);
  const first = recordEdit(draft, { tableId: "launch", rowId: "ooe", from: "Jan 2027", to: "Mar 2027", after: "2nd", reason: "Order of entry moved." }, mariana, at);
  const second = recordEdit(first, { tableId: "launch", rowId: "ooe", from: "Jan 2027", to: "Mar 2027", after: "3rd", reason: "Moved again." }, mariana, "2026-11-05T10:00:00.000Z");
  const events = tableEdits(second.edits, "launch");
  assert.deepEqual(events.map((edit) => [edit.cells[0].before, edit.cells[0].after, edit.by, edit.reason]), [["1st", "2nd", "Mariana Costa", "Order of entry moved."], ["2nd", "3rd", "Mariana Costa", "Moved again."]]);
  assert.equal(draft.edits.length + 2, second.edits.length);
  assert.throws(() => recordEdit(draft, { tableId: "launch", rowId: "ooe", from: "Jan 2027", to: "Mar 2027", after: "2nd", reason: " " }, mariana, at), /rationale/);
  assert.throws(() => recordEdit(draft, { tableId: "launch", rowId: "ooe", from: "Jan 2027", to: "Mar 2027", after: "1st", reason: "same" }, mariana, at), /not changed/);
  assert.throws(() => recordEdit(draft, { tableId: "nope", rowId: "ooe", from: "Jan 2027", to: "Mar 2027", after: "2nd", reason: "x" }, mariana, at), /does not exist/);
  assert.throws(() => recordEdit(draft, { tableId: "launch", rowId: "ooe", from: "Jan 2027", to: "Mar 2027", after: "2nd", reason: "x" }, owner(draft.forecastId), at), /Approver/);
});

test("structural changes: Setup values replay onto Version 1, which stays as loaded", () => {
  const v1 = versionState(version("sdz-ustekinumab:v1"));
  assert.deepEqual([v1.values["project-id"], v1.values["molecule"], v1.values["therapy-area"], v1.values["horizon"], v1.skus.length], ["SANITY-2026-CA01", "Semaglutide", "Oncology", "L+10", 3]);
  const v3 = versionState(version(U3));
  assert.deepEqual([v3.values["horizon"], v3.values["product-lifecycle"], v3.config["revenue-method"]], ["L+7", "After L-3", "Originator Benchmark"]);
  assert.ok(v3.skus.some((sku) => sku.pack === "2 Pre-filled pens") && !v3.skus.some((sku) => sku.pack === "1 VIAL"));
  assert.ok(!v3.segments.includes("Payer - Medicaid") && v3.segments.includes("Procurement - Tender"));
  assert.ok(v3.eventRows.includes("Regulatory decision"));
  assert.equal(versionState(version(U2)).values["horizon"], "L+10");
  const rows = (page) => setupRows(page, v3);
  assert.equal(rows("market-channel").find((row) => row.key === "Payer - Medicaid").status, "removed");
  assert.equal(rows("market-channel").find((row) => row.key === "Procurement - Tender").status, "added");
  assert.equal(rows("sku-pack").find((row) => row.key === "1 VIAL").status, "removed");
  assert.equal(rows("scope").find((row) => row.key === "horizon").status, "modified");
  assert.equal(rows("scope").find((row) => row.key === "molecule").status, "unchanged");
  for (const change of version(U3).structural) { assert.ok(change.by && change.at && change.reason && change.before && change.after); }
  assert.equal(structuralNature("sku-added"), "added");
  assert.equal(structuralNature("setup-option-removed"), "removed");
  assert.equal(structuralNature("config-changed"), "modified");
});

test("Project ID, molecule and therapy area cannot change; other fields record before, after, person, time and rationale", () => {
  const draft = version(U2);
  for (const fieldId of ["project-id", "molecule", "therapy-area"]) assert.throws(() => recordStructuralChange(draft, structural("scope", "setup-field-changed", fieldId, "x", { fieldId }), mariana, at), /cannot change/);
  assert.throws(() => recordStructuralChange(draft, structural("scope", "setup-field-changed", "Strength", "9 mg", { fieldId: "strength" }), mariana, at), /not an option/);
  assert.throws(() => recordStructuralChange(draft, structural("scope", "setup-field-changed", "Strength", "0.5 mg", { fieldId: "strength", reason: " " }), mariana, at), /rationale/);
  const next = recordStructuralChange(draft, structural("scope", "setup-field-changed", "Strength", "0.5 mg", { fieldId: "strength", reason: "Higher strength." }), mariana, at);
  const record = next.structural.at(-1);
  assert.deepEqual([record.before, record.after, record.by, record.at, record.reason], ["0.25 mg", "0.5 mg", "Mariana Costa", at, "Higher strength."]);
  assert.equal(versionState(next).values["strength"], "0.5 mg");
  assert.equal(versionState(draft).values["strength"], "0.25 mg");
  const noOption = recordStructuralChange(next, structural("market-channel", "setup-option-removed", "Payer - Public", ""), mariana, at);
  assert.ok(!versionState(noOption).segments.includes("Payer - Public"));
  assert.throws(() => recordStructuralChange(noOption, structural("market-channel", "setup-option-removed", "Payer - Public", ""), mariana, at), /already/);
  const category = recordStructuralChange(draft, structural("market-events", "row-added", "Launch readiness", ""), mariana, at);
  assert.ok(versionTables(category).find((table) => table.id === "market-events").rows.some((row) => row.label === "Launch readiness"));
  assert.throws(() => recordStructuralChange(draft, structural("market-events", "row-removed", "Impact", ""), mariana, at), /cannot be removed/);
});

test("edits to a table that the configuration no longer uses stay in the history", () => {
  const latest = version(U3);
  const split = recordStructuralChange(latest, structural("demand-revenue", "config-changed", "SKU Split", "Yes", { fieldId: "sku-split" }), mariana, at);
  assert.ok(!versionTables(split).some((table) => table.id === "launch"));
  assert.equal(split.edits.length, latest.edits.length);
  const inactive = inactiveEditedTables(split).map((item) => item.tableId);
  assert.ok(inactive.includes("launch") && inactive.includes("demand") && inactive.includes("revenue"));
  assert.equal(tableEdits(split.edits, "launch").length, 1);
  assert.deepEqual(inactiveEditedTables(latest), []);
});

test("submitting preserves the version; only the Approver decides, a rejection needs a reason, and approval needs every item approved", () => {
  const submitted = version("sdz-edaravone:v2");
  assert.ok(submitted.submitted);
  const before = JSON.stringify(submitted);
  assert.throws(() => recordEdit(submitted, { tableId: "revenue", rowId: "sandoz-tpc", from: "Jan 2027", to: "Dec 2027", after: "$ 1", reason: "late" }, mariana, at), /preserved/);
  assert.throws(() => decideItem(submitted, decisionItems(submitted)[0], "Approved", "", mariana, at), /Approver/);
  const o = owner("sdz-edaravone");
  assert.throws(() => decideItem(submitted, decisionItems(submitted)[0], "Rejected", " ", o, at), /reason/);
  assert.throws(() => decideReviewVersion(submitted, "Approved", "", o, at), /Approve every/);
  let working = submitted;
  for (const id of decisionItems(submitted)) working = decideItem(working, id, "Approved", "", o, at);
  assert.equal(decideReviewVersion(working, "Approved", "", o, at).ownerDecision.status, "Approved");
  assert.throws(() => decideReviewVersion(submitted, "Rejected", "", o, at), /reason/);
  const rejected = decideReviewVersion(submitted, "Rejected", "Margin target needs regional alignment.", o, at);
  assert.equal(rejected.ownerDecision.reason, "Margin target needs regional alignment.");
  assert.equal(JSON.stringify(submitted), before);
  const all = initialReviewVersions();
  const next = createReviewIteration(all, rejected, "Address Approver feedback", mariana, at);
  assert.ok(!next.submitted && !next.ownerDecision && next.basedOn === rejected.id && next.number > rejected.number && next.edits.length === rejected.edits.length);
});

test("any team member can submit a working version; the Base case and an empty version cannot be submitted", () => {
  const draft = version(U3);
  const submitted = submitReviewVersion(draft, pedro, at);
  assert.deepEqual([submitted.submitted.by, submitted.workflow.at(-1).kind], ["Pedro Alves", "submission"]);
  assert.ok(!draft.submitted);
  assert.throws(() => submitReviewVersion(version("sdz-ustekinumab:v1"), mariana, at), /preserved/);
  assert.throws(() => submitReviewVersion(submitted, mariana, at), /preserved/);
  assert.throws(() => submitReviewVersion(draft, owner(draft.forecastId), at), /Approver/);
});

test("versions number 1, 1.1, 1.2 from Version 1 until approval, then the approved version becomes 2", () => {
  const versions = initialReviewVersions().filter((item) => item.forecastId === "sdz-ustekinumab");
  const labels = versionLabels(versions);
  assert.deepEqual(versions.map((item) => labels[item.id]), ["1", "1.1", "1.2"]);
  assert.equal(derivedFromVersion(versions[2], versions).id, versions[0].id);
  assert.equal(derivedFromVersion(versions[1], versions).id, versions[0].id);
  const approved = versions.map((item, index) => index === 2 ? { ...item, ownerDecision: { status: "Approved", by: "Approver", at, reason: "" } } : item);
  assert.equal(versionLabels(approved)[versions[2].id], "2");
  assert.equal(versionLabels([...approved, { ...versions[2], id: "x", number: 4, ownerDecision: undefined }])["x"], "2.1");
});

test("seed data uses only Forecast-tab periods and rows", () => {
  for (const item of initialReviewVersions()) {
    const tables = versionTables(item);
    for (const edit of item.edits) {
      const table = tables.find((entry) => entry.id === edit.tableId);
      assert.ok(table, `${item.id}: ${edit.tableId}`);
      assert.ok(table.rows.some((row) => row.id === edit.rowId));
      assert.ok(edit.cells.every((cell) => table.columns.includes(cell.period)));
      assert.ok(edit.reason.trim() && edit.by && edit.at);
    }
  }
});
