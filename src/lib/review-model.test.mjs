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
const owner = (forecastId) => ({ id: "owner", name: REVIEW_FORECASTS.find((item) => item.id === forecastId).owner, specialty: "Forecast Owner", stage: "owner" });
const structural = (page, kind, subject, after, extra = {}) => ({ page, kind, subject, after, reason: "Because.", ...extra });

test("Review steps are the Forecast Workspace steps, in the Forecast order", () => {
  assert.deepEqual(REVIEW_STEPS.map((step) => step.label), WORKSPACE_STEPS.map((step) => step.label));
  assert.deepEqual(REVIEW_STEPS.map((step) => step.label), ["Market Estimation", "Market Events", "Launch Details", "Demand Estimation", "Revenue Estimation"]);
  const steps = buildTables(baseSetup()).map((table) => table.step);
  assert.deepEqual(steps, [...steps].sort((a, b) => REVIEW_STEPS.findIndex((s) => s.slug === a) - REVIEW_STEPS.findIndex((s) => s.slug === b)));
});

test("the Setup comparison covers every field of the four Setup pages", () => {
  assert.deepEqual(SETUP_PAGES.map((page) => page.label), ["Scope Configuration", "Launch & Lifecycle Configuration", "Volume and Selling unit Details", "Market & Channel Segmentation"]);
  // Scope Configuration leaves out the identity fields (Project ID, Molecule, Therapy Area), which are shown in Scope and cannot change.
  const scope = setupRows("scope", baseSetup());
  assert.deepEqual(scope.map((row) => row.label), ["CCO Platform", "Product Source", "Dosage Form", "Strength", "Geography", "Bulk-up", "Forecast Time Granularity", "Model Start Date", "Forecast Horizon", "Forecast Level", "Scenario", "Indication", "ATC Code", "NFC Code", "Volume Definition"]);
  assert.deepEqual(scope.find((row) => row.key === "geography"), { key: "geography", label: "Geography", before: "Canada", current: "Canada", status: "unchanged" });
  assert.ok(!scope.some((row) => ["project-id", "molecule", "therapy-area", "anchor-market", "bulkup-parameter", "l0-year"].includes(row.key)));
  assert.equal(setupRows("launch-lifecycle", baseSetup()).length, 8);
  assert.equal(SETUP_FIELDS.find((field) => field.id === "molecule").value, "Semaglutide");
  assert.ok(setupRows("market-channel", baseSetup()).every((row) => row.status === "unchanged"));
});

test("tables show the Forecast pages' rows and the complete period range", () => {
  const tables = buildTables(baseSetup());
  const estimation = tables.find((table) => table.id === "market-estimation");
  assert.deepEqual(estimation.rows.map((row) => row.label), ["Prevalent/Incidence Population", "Diagnosis rate (Dx)", "Treatment rate (Tx)", "Disease Stage/Biomarker %", "Treatment Category / Class Share %", "Product Share %", "Dosage (in mg OR units per day)", "DoT (# of days)", "Compliance (%)"]);
  assert.equal(estimation.columns.length, 24);
  assert.deepEqual([estimation.columns[0], estimation.columns.at(-1)], ["Jan 2026", "Dec 2027"]);
  assert.ok(tables.every((table) => table.rows.every((row) => row.base.length === table.columns.length)));
  // Market Events: each event is a column; its properties are the rows.
  const events = tables.find((table) => table.id === "market-events");
  assert.deepEqual(events.rows.map((row) => row.label), ["Event Name", "Start Date", "TTP (Months to Peak)", "Impact"]);
  assert.deepEqual(events.columns, ["Event 1", "Event 2", "Event 3"]);
  assert.deepEqual(events.rows.find((row) => row.id === "event-name").base, ["Event Name 1", "Event Name 2", "Event Name 3"]);
  assert.deepEqual(tables.filter((table) => table.step === "demand" && table.id.startsWith("seg-")).map((table) => table.rows.map((row) => row.label)), [["Retail", "Hospital"], ["Public", "Private", "Medicare", "Medicaid"]]);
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
  // Selling unit split uses the selling units configured in Setup.
  const split = recordStructuralChange(draft, structural("demand", "config-changed", "Selling unit split", "Yes", { fieldId: "sku-split" }), mariana, at);
  const launch = versionTables(split).filter((table) => table.step === "launch-details");
  assert.deepEqual(launch.map((table) => table.title), baseSetup().skus.map((sku) => `Launch Details: ${sku.pack}`));
  assert.throws(() => recordStructuralChange(draft, structural("demand", "config-changed", "Selling unit split", "Maybe", { fieldId: "sku-split" }), mariana, at), /not an option/);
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
  assert.throws(() => recordEdit(draft, { tableId: "launch", rowId: "ooe", from: "Jan 2027", to: "Mar 2027", after: "2nd", reason: "x" }, owner(draft.forecastId), at), /Forecast Owner/);
});

test("structural changes: Setup values replay onto Version 1, which stays as loaded", () => {
  const v1 = versionState(version("sdz-ustekinumab:v1"));
  assert.deepEqual([v1.values["project-id"], v1.values["molecule"], v1.values["therapy-area"], v1.values["horizon"], v1.skus.length], ["SANITY-2026-CA01", "Semaglutide", "Oncology", "L+10", 3]);
  const v3 = versionState(version(U3));
  assert.deepEqual([v3.values["horizon"], v3.values["product-lifecycle"], v3.config["revenue-method"]], ["L+7", "After L-3", "Originator Benchmark"]);
  assert.ok(v3.skus.some((sku) => sku.pack === "2 Pre-filled pens") && !v3.skus.some((sku) => sku.pack === "1 VIAL"));
  assert.ok(!v3.segments.includes("Payer - Medicaid") && v3.segments.includes("Procurement - Tender"));
  assert.deepEqual(v3.events, ["Event 1", "Event 2", "Event 3", "Event 4"]);
  assert.equal(versionState(version(U2)).values["horizon"], "L+10");
  const rows = (page) => setupRows(page, v3);
  // Each segmentation field is one row listing what is ticked: Payer lost Medicaid, Procurement gained Tender.
  const field = (key) => { const row = rows("market-channel").find((item) => item.key === key); return [row.before, row.current, row.status]; };
  assert.deepEqual(field("Payer"), ["Public, Private, Medicare, Medicaid", "Public, Private, Medicare", "modified"]);
  assert.deepEqual(field("Procurement"), ["None selected", "Tender", "modified"]);
  assert.deepEqual(field("Product Type"), ["Retail, Hospital", "Retail, Hospital", "unchanged"]);
  assert.deepEqual(field("Sub-national or Provinces"), ["Not selected", "Not selected", "unchanged"]);
  assert.deepEqual(rows("market-channel").map((row) => row.label), ["Segmentation type", "Product Type", "Payer", "Procurement", "Molecule", "Sub-national or Provinces"]);
  assert.equal(rows("sku-pack").find((row) => row.key === "1 VIAL").status, "removed");
  assert.equal(rows("scope").find((row) => row.key === "horizon").status, "modified");
  assert.equal(rows("scope").find((row) => row.key === "molecule"), undefined);
  // Geography is multi-select: each country is its own row. Bulk-up switched on from None brings in its three dependent fields.
  assert.deepEqual(["before", "current", "status"].map((key) => rows("scope").find((row) => row.key === "geography")[key]), ["Canada", "Canada, United States", "modified"]);
  assert.deepEqual(v3.multi.geography, ["Canada", "United States"]);
  assert.equal(rows("scope").find((row) => row.key === "bulk-up").status, "modified");
  assert.deepEqual(["bulkup-parameter", "l0-year"].map((key) => { const row = rows("scope").find((item) => item.key === key); return [row.before, row.current, row.status]; }), [["Not applicable", "Volume", "added"], ["Not applicable", "2027", "added"]]);
  assert.deepEqual(["before", "current", "status"].map((key) => rows("scope").find((row) => row.key === "anchor-market")[key]), ["Not applicable", "EU5, US", "added"]);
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
  // Adding an event is a structural change: it adds a column to Market Events. Its values are then parameters that can be edited.
  const added = recordStructuralChange(draft, structural("market-events", "event-added", "Event 4", ""), mariana, at);
  assert.deepEqual([added.structural.at(-1).before, added.structural.at(-1).after], ["Not in Market Events", "Event added"]);
  const eventsTable = versionTables(added).find((table) => table.id === "market-events");
  assert.deepEqual([eventsTable.columns, eventsTable.newColumns], [["Event 1", "Event 2", "Event 3", "Event 4"], ["Event 4"]]);
  assert.deepEqual(eventsTable.rows.find((row) => row.id === "impact").base, ["60 %", "60 %", "60 %", "60 %"]);
  assert.throws(() => recordStructuralChange(draft, structural("market-events", "event-added", "Event 6", ""), mariana, at), /next event is Event 4/);
  assert.throws(() => recordStructuralChange(added, structural("market-events", "event-added", "Event 4", ""), mariana, at), /already exists/);
  // Changing a start date, TTP or impact is a parameter edit, not a structural change.
  const edited = recordEdit(added, { tableId: "market-events", rowId: "start-date", from: "Event 2", to: "Event 2", after: "2022-01-01", reason: "Moved." }, mariana, at);
  assert.equal(edited.structural.length, added.structural.length);
  assert.deepEqual(edited.edits.at(-1).cells, [{ period: "Event 2", before: "2021-06-01", after: "2022-01-01" }]);
  assert.equal(replayTable(versionTables(edited).find((table) => table.id === "market-events"), edited.edits).find((row) => row.id === "start-date").cells[1].current, "2022-01-01");
});

test("edits to a table that the configuration no longer uses stay in the history", () => {
  const latest = version(U3);
  const split = recordStructuralChange(latest, structural("demand", "config-changed", "Selling unit split", "Yes", { fieldId: "sku-split" }), mariana, at);
  assert.ok(!versionTables(split).some((table) => table.id === "launch"));
  assert.equal(split.edits.length, latest.edits.length);
  const inactive = inactiveEditedTables(split).map((item) => item.tableId);
  assert.ok(inactive.includes("launch") && inactive.includes("demand") && inactive.includes("revenue"));
  assert.equal(tableEdits(split.edits, "launch").length, 1);
  assert.deepEqual(inactiveEditedTables(latest), []);
});

test("submitting preserves the version; only the Forecast Owner decides, a rejection needs a reason, and approval needs every item approved", () => {
  const submitted = version("sdz-edaravone:v2");
  assert.ok(submitted.submitted);
  const before = JSON.stringify(submitted);
  assert.throws(() => recordEdit(submitted, { tableId: "revenue", rowId: "sandoz-tpc", from: "Jan 2027", to: "Dec 2027", after: "$ 1", reason: "late" }, mariana, at), /preserved/);
  assert.throws(() => decideItem(submitted, decisionItems(submitted)[0], "Approved", "", mariana, at), /Forecast Owner/);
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
  const next = createReviewIteration(all, rejected, "Address Forecast Owner feedback", mariana, at);
  assert.ok(!next.submitted && !next.ownerDecision && next.basedOn === rejected.id && next.number > rejected.number && next.edits.length === rejected.edits.length);
});

test("any team member can submit a working version; the Base case and an empty version cannot be submitted", () => {
  const draft = version(U3);
  const submitted = submitReviewVersion(draft, pedro, at);
  assert.deepEqual([submitted.submitted.by, submitted.workflow.at(-1).kind], ["Pedro Alves", "submission"]);
  assert.ok(!draft.submitted);
  assert.throws(() => submitReviewVersion(version("sdz-ustekinumab:v1"), mariana, at), /preserved/);
  assert.throws(() => submitReviewVersion(submitted, mariana, at), /preserved/);
  assert.throws(() => submitReviewVersion(draft, owner(draft.forecastId), at), /Forecast Owner/);
});

test("versions number 1, 1.1, 1.2 from Version 1 until approval, then the approved version becomes 2", () => {
  const versions = initialReviewVersions().filter((item) => item.forecastId === "sdz-ustekinumab");
  const labels = versionLabels(versions);
  assert.deepEqual(versions.map((item) => labels[item.id]), ["1", "1.1", "1.2"]);
  assert.equal(derivedFromVersion(versions[2], versions).id, versions[0].id);
  assert.equal(derivedFromVersion(versions[1], versions).id, versions[0].id);
  const approved = versions.map((item, index) => index === 2 ? { ...item, ownerDecision: { status: "Approved", by: "Forecast Owner", at, reason: "" } } : item);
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

test("Geography takes several countries; Bulk-up opens Anchor Market, Bulk-up Parameter and L0 Year", () => {
  const draft = version(U2);
  const geo = (kind, country) => structural("scope", kind, `Geography - ${country}`, kind === "setup-option-added" ? "Selected" : "Not selected", { fieldId: "geography" });
  let next = recordStructuralChange(draft, geo("setup-option-added", "Germany"), mariana, at);
  next = recordStructuralChange(next, geo("setup-option-added", "France"), mariana, at);
  assert.deepEqual(versionState(next).multi.geography, ["Canada", "Germany", "France"]);
  next = recordStructuralChange(next, geo("setup-option-removed", "Germany"), mariana, at);
  assert.deepEqual(versionState(next).multi.geography, ["Canada", "France"]);
  assert.throws(() => recordStructuralChange(next, geo("setup-option-added", "France"), mariana, at), /already/);
  assert.throws(() => recordStructuralChange(next, geo("setup-option-added", "Spain"), mariana, at), /not an option/);
  assert.throws(() => recordStructuralChange(next, structural("scope", "setup-field-changed", "Geography", "Germany", { fieldId: "geography" }), mariana, at), /options/);
  const only = recordStructuralChange(draft, geo("setup-option-added", "Germany"), mariana, at);
  const last = recordStructuralChange(only, geo("setup-option-removed", "Germany"), mariana, at);
  assert.throws(() => recordStructuralChange(last, geo("setup-option-removed", "Canada"), mariana, at), /at least one/);
  // Dependent fields need a Bulk-up region.
  const dep = (id, subject, after) => structural("scope", "setup-field-changed", subject, after, { fieldId: id });
  assert.throws(() => recordStructuralChange(draft, dep("l0-year", "L0 Year (Sandoz Launch Year)", "2028"), mariana, at), /Bulk-up region/);
  assert.throws(() => recordStructuralChange(draft, structural("scope", "setup-option-added", "Anchor Market - US", "Selected", { fieldId: "anchor-market" }), mariana, at), /Bulk-up region/);
  let bulk = recordStructuralChange(draft, dep("bulk-up", "Bulk-up", "Europe"), mariana, at);
  assert.throws(() => recordStructuralChange(bulk, dep("l0-year", "L0 Year (Sandoz Launch Year)", "28"), mariana, at), /four-digit/);
  assert.throws(() => recordStructuralChange(bulk, dep("bulkup-parameter", "Bulk-up Parameter", "Share"), mariana, at), /not an option/);
  bulk = recordStructuralChange(bulk, dep("l0-year", "L0 Year (Sandoz Launch Year)", "2028"), mariana, at);
  bulk = recordStructuralChange(bulk, dep("bulkup-parameter", "Bulk-up Parameter", "Price"), mariana, at);
  const rows = setupRows("scope", versionState(bulk));
  assert.deepEqual(["l0-year", "bulkup-parameter"].map((key) => rows.find((row) => row.key === key).current), ["2028", "Price"]);
  // Switching Bulk-up back to None removes the dependent fields and resets them.
  const off = recordStructuralChange(bulk, dep("bulk-up", "Bulk-up", "None"), mariana, at);
  assert.ok(!setupRows("scope", versionState(off)).some((row) => ["l0-year", "bulkup-parameter"].includes(row.key) || row.key === "anchor-market"));
  assert.equal(versionState(off).values["l0-year"], "2027");
});
