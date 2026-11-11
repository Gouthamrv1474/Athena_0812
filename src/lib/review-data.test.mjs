import assert from "node:assert/strict";
import { test } from "node:test";
import {
  REVIEW_FORECASTS, REVIEW_GROUPS, REVIEW_USERS, validateChange, formatReviewValue, formatReviewDifference, initialReviewVersions,
  createReviewIteration, recordReviewDecision, addReviewContribution, recordAssumptionChange,
  submitReviewVersion, reviewVersionBlockers, decideReviewVersion, migrateReviewVersion,
  getChangedCountries, latestVersionActivity, replayTable, recordStructuralChange, versionScope, REVIEW_MODULES,
  versionLabels, derivedFromVersion, STRUCTURAL_CATEGORIES,
} from "./review-data.ts";
import { GEOGRAPHY_MAPPING, DEFAULT_CHANNELS, GTN_COMPONENTS, COGS_MARGIN, MARKET_EVENTS, CURVES } from "./forecast-data.ts";

const version = (id) => initialReviewVersions().find((item) => item.id === id);
const U3 = "sdz-ustekinumab:v3";

function assumption(kind, proposed) {
  return { ...REVIEW_FORECASTS[0].changes[0], kind, countries: [{ country: "Germany", values: [{ year: 2027, base: 50, proposed }] }] };
}

test("changed assumptions follow input modules and older saved groups migrate without changing data", () => {
  assert.deepEqual(REVIEW_GROUPS, ["Baseline market", "Market events", "Channel split", "Launch", "Penetration", "Gross-to-net inputs"]);
  const latest = version(U3);
  for (const change of latest.changes) assert.ok(REVIEW_GROUPS.includes(change.group));
  const old = structuredClone(latest);
  const legacy = { severity: "Epidemiology", treated: "Testing", penetration: "Treatment and shares", price: "Price and gross-to-net", gtn: "Price and gross-to-net" };
  for (const change of [...old.changes, ...old.assumptions]) if (legacy[change.id]) change.group = legacy[change.id];
  const migrated = migrateReviewVersion(old);
  assert.deepEqual(migrated.changes, latest.changes);
  assert.deepEqual(migrated.assumptions, latest.assumptions);
  assert.deepEqual(migrated.audit, old.audit);
  assert.deepEqual(migrated.decisions, old.decisions);
});

test("browser-saved versions with retired output snapshots keep their data", () => {
  const saved = { ...structuredClone(version(U3)), outcomes: [{ country: "Germany", year: 2027, patients: 1, vials: 1, netSales: 1 }], outcomeModel: "reference-input-example-v1" };
  const migrated = migrateReviewVersion(saved);
  assert.equal("outcomes" in migrated, false);
  assert.deepEqual(migrated.audit, saved.audit);
  assert.deepEqual(migrated.assumptions, saved.assumptions);
});

test("treatment shares are checked per country and month, including unchanged routes", () => {
  const change = assumption("share", 70);
  change.countries[0].shareSets = [{ month: "Jan 2027", values: [70, 30] }, { month: "Feb 2027", values: [70, 40] }];
  change.countries.push({ country: "France", values: [{ year: 2027, base: 60, proposed: 60 }], shareSets: [{ month: "Feb 2027", values: [60, 40] }] });
  assert.deepEqual(validateChange(change), ["Germany, Feb 2027: IV + SC = 110%. Treatment shares must total 100%."]);
});

test("rates, shares and SKU splits allow boundaries but reject out-of-range values", () => {
  for (const kind of ["rate", "share", "sku-split"]) {
    for (const value of [0, 100]) assert.equal(validateChange(assumption(kind, value)).length, 0);
    for (const value of [-1, 101]) assert.equal(validateChange(assumption(kind, value)).length, 1);
  }
});

test("price, dosing and gross-to-net reject negative and non-finite numbers", () => {
  for (const kind of ["price", "vials", "gtn"]) {
    assert.equal(validateChange(assumption(kind, 0)).length, 0);
    for (const value of [-0.01, NaN, Infinity]) assert.equal(validateChange(assumption(kind, value)).length, 1);
  }
});

test("one assumption cannot contain both administration routes", () => {
  const change = { ...assumption("share", 50), route: "IV/SC" };
  assert.match(validateChange(change)[0], /either IV or SC/);
});

test("annual assumptions retain every model year and the examples pass validation", () => {
  const changes = REVIEW_FORECASTS.flatMap((forecast) => forecast.changes);
  assert.equal(changes.filter((change) => validateChange(change).length > 0).length, 0);
  for (const change of changes.filter((item) => !item.scalar)) {
    for (const country of change.countries) assert.deepEqual(country.values.map((value) => value.year), [2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031]);
  }
});

test("differences retain units and distinguish percentage points", () => {
  assert.equal(formatReviewValue(10, "%", true), "+10 pp");
  assert.equal(formatReviewValue(-10, "USD/vial", true), "-10 USD/vial");
  assert.equal(formatReviewValue(2000, "patients", true), "+2,000 patients");
});

test("input tables use the Forecast's own fields and values, not the earlier spreadsheet fields", () => {
  const [ustekinumab, edaravone] = REVIEW_FORECASTS;
  assert.equal(ustekinumab.methodology, "Epidemiology-based");
  assert.equal(ustekinumab.pricingMethodology, "Originator benchmark");
  const labels = (forecast) => forecast.baseModel.map((change) => change.label);
  for (const label of ["Total population", "Prevalence of plaque psoriasis", "Moderate-to-severe (% of prevalent)", "Diagnosed & treated systemically", "Biologic-eligible",
    "IL-23 class label expansion · Year", "IL-23 class label expansion · Volume impact", "Guideline update: earlier biologic use · Year", "New oral entrant (TYK2) · Volume impact", "Retail", "Hospital", "Tender", "Non-tender", "Launch date", "Penetration methodology",
    "Originator price", "Biosimilar discount vs. originator", "SDZ rebates", "COGS per unit"]) assert.ok(labels(ustekinumab).includes(label), label);
  for (const retired of ["Dosage", "Duration of treatment (DoT)", "Compliance", "Sandoz TPC", "SKU 1 split", "Order of entry (OoE)", "Competition scenario", "Retail segment"]) {
    assert.ok(!labels(ustekinumab).includes(retired) && !labels(edaravone).includes(retired), retired);
  }
  assert.ok(labels(edaravone).includes("Target gross margin") && labels(edaravone).includes("COGS per unit"));
  assert.ok(!labels(edaravone).includes("Biosimilar discount vs. originator") && !labels(edaravone).some((label) => label.includes("IL-23")));
});

test("Base values match the Forecast screens", () => {
  const base = version("sdz-ustekinumab:v1");
  const first = (id, country = "Germany", year = 2027) => base.assumptions.find((item) => item.id === id).countries.find((item) => item.country === country).values.find((value) => value.year === year).base;
  assert.equal(first("price"), GTN_COMPONENTS[0].value);
  assert.equal(first("originator-discount"), GTN_COMPONENTS[1].value);
  assert.equal(first("gtn"), GTN_COMPONENTS[2].value);
  assert.equal(first("tpc"), COGS_MARGIN[0].value);
  assert.deepEqual(DEFAULT_CHANNELS.map((channel) => first(`segment-${channel.id}`)), DEFAULT_CHANNELS.map((channel) => channel.share));
  assert.deepEqual([2027, 2028, 2029, 2030, 2031].map((year) => first("penetration", "Germany", year)), CURVES.ooe.slice(0, 5));
  assert.equal(first("launch"), "2027-03-01");
  // Each Forecast event has its own year and volume impact parameter.
  for (const event of MARKET_EVENTS) {
    const year = base.assumptions.find((item) => item.label === `${event.name} · Year`);
    const impact = base.assumptions.find((item) => item.label === `${event.name} · Volume impact`);
    assert.equal(year.countries[0].values[0].base, event.year, event.name);
    assert.equal(impact.countries[0].values[0].base, Number(event.impact.replaceAll("−", "-").replaceAll("%", "")), event.name);
  }
  const population = version(U3).assumptions.find((item) => item.id === "population").countries.reduce((total, country) => total + country.values[0].base, 0);
  assert.equal(Number(population.toFixed(1)), 388.4);
  assert.equal(REVIEW_FORECASTS[1].baseModel.find((item) => item.id === "price").unit, "USD/unit");
  assert.equal(version("sdz-edaravone:v1").assumptions.find((item) => item.id === "launch").countries[0].values[0].base, "2027-09-01");
});

test("channel shares total 100% in every market and period, in the Base and after the channel changes", () => {
  for (const [id, ids] of [["sdz-ustekinumab:v1", ["retail", "hospital", "tender", "non-tender"]], [U3, ["retail", "hospital", "tender", "non-tender", "specialty"]]]) {
    const item = version(id);
    const tables = ids.map((channel) => replayTable(item.assumptions.find((change) => change.id === `segment-${channel}`), item.audit));
    for (const [index, market] of tables[0].entries()) {
      market.cells.forEach((cell, period) => {
        const total = tables.reduce((sum, table) => sum + Number(table[index].cells[period].current), 0);
        assert.equal(total, 100, `${id} ${market.country} ${cell.year}`);
      });
    }
  }
  assert.ok(version(U3).assumptions.some((item) => item.id === "segment-specialty"));
  assert.ok(version("sdz-ustekinumab:v1").assumptions.some((item) => item.id === "segment-non-tender") && !version("sdz-ustekinumab:v1").assumptions.some((item) => item.id === "segment-specialty"));
});

test("date and text assumptions retain readable before/after values and meaningful differences", () => {
  assert.equal(formatReviewValue("2027-10-01", "date"), "1 October 2027");
  assert.equal(formatReviewDifference("2027-07-01", "2027-10-01", "date"), "+92 days");
  assert.equal(formatReviewDifference("2027", "2028", "text"), "Changed");
  const latest = version(U3);
  assert.equal(latest.audit.find((event) => event.assumptionId === "launch").after, "2027-06-01");
  assert.deepEqual(latest.audit.filter((event) => event.assumptionId === "event-il23-year").map((event) => [event.country, event.before, event.after]), [["All markets", "2027", "2028"]]);
});

const at = "2026-11-05T12:00:00.000Z";
const teamMember = REVIEW_USERS[0];
const coworker = REVIEW_USERS[1];
const regionalMember = REVIEW_USERS[2];
const owner = { id: "owner", name: "Rishabh K.", specialty: "Forecast Approver", stage: "owner" };
const submittedVersion = () => version("sdz-edaravone:v2");
const validDraft = () => createReviewIteration(initialReviewVersions(), submittedVersion(), "Next team iteration", teamMember, at);

test("the first editor sees a complete pre-populated Base model and an empty audit trail", () => {
  const base = version("sdz-ustekinumab:v1");
  assert.equal(base.audit.length, 0);
  assert.equal(base.changes.length, 0);
  assert.equal(base.assumptions.length, 24);
  assert.ok(base.assumptions.every((change) => change.countries.every((country) => country.values.every((value) => value.base === value.proposed))));
});

test("new versions preserve earlier iterations and their independent snapshots", () => {
  const versions = initialReviewVersions();
  const before = JSON.stringify(versions);
  const source = versions.find((item) => item.id === "sdz-ustekinumab:v2");
  const next = createReviewIteration(versions, source, "New evidence", teamMember, at);
  assert.equal(next.number, 4);
  assert.equal(next.basedOn, source.id);
  next.changes[0].countries[0].values[0].proposed = 15000;
  assert.equal(JSON.stringify(versions), before);
  assert.throws(() => createReviewIteration(versions, source, " ", teamMember, at), /name or short reason/);
});

test("the demo contains every repeated edit, rather than only the latest assumption value", () => {
  const events = version(U3).audit.filter((entry) => entry.assumptionId === "severity" && entry.country === "Germany");
  assert.deepEqual(events.map((event) => [event.before, event.after, event.by]), [
    [20, 22, "Mariana Costa"], [22, 23, "Pedro Alves"], [23, 24, "Pedro Alves"],
  ]);
  assert.ok(events.every((event) => event.reason && Number.isFinite(Date.parse(event.at))));
});

test("the collaborative example has distinct contributors, each with recorded edits", () => {
  const latest = version(U3);
  const members = ["Mariana Costa", "Pedro Alves", "Sofia Martins"];
  assert.deepEqual([...new Set(latest.changes.map((change) => change.editor))].sort(), members);
  for (const name of members) assert.ok(latest.audit.some((event) => event.kind === "assumption" && event.by === name), name);
});

test("multiple edits by the same user append events and preserve actual before values", () => {
  const versions = initialReviewVersions();
  const base = versions.find((item) => item.id === "sdz-ustekinumab:v1");
  const draft = createReviewIteration(versions, base, "Local update", teamMember, at);
  const first = recordAssumptionChange(draft, "severity", "Germany", 2027, 22, "First registry update", teamMember, at);
  const second = recordAssumptionChange(first, "severity", "Germany", 2027, 24, "New registry evidence", teamMember, "2026-11-05T13:00:00.000Z");
  const events = second.audit.filter((event) => event.kind === "assumption");
  assert.deepEqual(events.map((event) => [event.before, event.after]), [[20, 22], [22, 24]]);
  assert.equal(second.changes[0].countries[0].values.find((value) => value.year === 2027).base, 20);
  assert.equal(base.audit.length, 0);
  assert.throws(() => recordAssumptionChange(first, "severity", "Germany", 2027, 25, " ", teamMember, at), /rationale/);
});

test("coworker notes stay on the shared version and are distinct from numeric edits", () => {
  const original = validDraft();
  const first = addReviewContribution(original, "price", "Tender evidence checked", teamMember, at);
  const second = addReviewContribution(first, "price", "Rebate reviewed", coworker, at);
  assert.equal(second.id, first.id);
  assert.equal(second.contributions.length, 2);
  assert.equal(second.audit.at(-1).kind, "contribution");
  assert.equal(second.audit.at(-1).by, coworker.name);
  assert.equal(second.audit.at(-1).before, undefined);
  assert.deepEqual(second.changes, original.changes);
  assert.throws(() => addReviewContribution(first, "price", " ", coworker, at), /reason/);
});

test("team submission does not require team assumption approval or invented stage sign-offs", () => {
  for (const user of [teamMember, regionalMember]) {
    const draft = validDraft();
    assert.deepEqual(draft.decisions, {});
    assert.equal(reviewVersionBlockers(draft).length, 0);
    const submitted = submitReviewVersion(draft, user, at);
    assert.equal(submitted.submitted.by, user.name);
    assert.equal(submitted.audit.at(-1).kind, "submission");
    assert.equal(submitted.published, undefined);
    assert.equal(submitted.sanity, undefined);
  }
});

test("Review submission and Approver approval do not depend on model validation", () => {
  const latest = version(U3);
  let submitted = submitReviewVersion(latest, teamMember, at);
  const forecastApprover = { ...owner, name: REVIEW_FORECASTS.find((forecast) => forecast.id === latest.forecastId).owner };
  for (const change of [...submitted.changes, ...submitted.structural]) submitted = recordReviewDecision(submitted, change.id, "Accepted", "", forecastApprover, at);
  assert.equal(decideReviewVersion(submitted, "Approved", "", forecastApprover, at).ownerDecision.status, "Approved");
  const draft = recordAssumptionChange(validDraft(), "price", "Germany", 2027, 130, "New cost assumption", teamMember, at);
  assert.equal(submitReviewVersion(draft, teamMember, at).submitted.by, teamMember.name);
});

test("an older valid Version 1.1 can be submitted without cloning or changing Version 1.2", () => {
  const versions = initialReviewVersions();
  const version2 = versions.find((item) => item.id === "sdz-ustekinumab:v2");
  const version3 = versions.find((item) => item.id === U3);
  const before = JSON.stringify(version3);
  const submitted = submitReviewVersion(version2, teamMember, at);
  assert.equal(submitted.id, version2.id);
  assert.equal(submitted.number, 2);
  assert.deepEqual(submitted.assumptions, version2.assumptions);
  assert.equal(submitted.submitted.by, teamMember.name);
  assert.equal(JSON.stringify(version3), before);
  assert.equal(version3.submitted, undefined);
  assert.throws(() => submitReviewVersion(submitted, teamMember, at), /submitted version is preserved/);
});

test("team preview has no Approver approval rights, and another drug's Approver cannot approve", () => {
  const submitted = submittedVersion();
  for (const user of [teamMember, regionalMember, { ...owner, name: "Nalina S." }]) {
    assert.throws(() => recordReviewDecision(submitted, "price", "Accepted", "", user, at), /Only this forecast's Approver/);
    assert.throws(() => decideReviewVersion(submitted, "Approved", "", user, at), /Only this forecast's Approver/);
  }
  assert.throws(() => recordReviewDecision(validDraft(), "price", "Accepted", "", owner, at), /team must submit/);
});

test("Approver approves submitted assumptions and then the version, without publishing", () => {
  const approvedAssumption = submittedVersion().changes.reduce((item, change) => recordReviewDecision(item, change.id, "Accepted", "", owner, at), submittedVersion());
  const approvedVersion = decideReviewVersion(approvedAssumption, "Approved", "", owner, at);
  assert.equal(approvedVersion.ownerDecision.status, "Approved");
  assert.equal(approvedVersion.decisions.price.by, owner.name);
  assert.equal(approvedVersion.audit.at(-1).kind, "decision");
  assert.equal(approvedVersion.published, undefined);
  assert.equal(approvedVersion.final, undefined);
  assert.equal(approvedVersion.sanity, undefined);
  assert.throws(() => decideReviewVersion(submittedVersion(), "Approved", "", owner, at), /Approve each changed assumption/);
});

test("Approver rejection records a mandatory rationale", () => {
  assert.throws(() => recordReviewDecision(submittedVersion(), "price", "Sent back", " ", owner, at), /reason/);
  assert.throws(() => decideReviewVersion(submittedVersion(), "Rejected", " ", owner, at), /reason/);
  const rejectedAssumption = recordReviewDecision(submittedVersion(), "price", "Sent back", "Verify cost evidence", owner, at);
  const rejectedVersion = decideReviewVersion(rejectedAssumption, "Rejected", "Team must reconcile cost evidence", owner, at);
  assert.equal(rejectedVersion.ownerDecision.reason, "Team must reconcile cost evidence");
  assert.equal(rejectedVersion.decisions.price.reason, "Verify cost evidence");
});

test("submitted snapshots are frozen and subsequent team iterations reset Approver decisions", () => {
  const submitted = submittedVersion();
  assert.throws(() => addReviewContribution(submitted, "price", "Later note", coworker, at), /submitted version is preserved/);
  assert.throws(() => recordAssumptionChange(submitted, "price", "Germany", 2027, 130, "New terms", coworker, at), /submitted version is preserved/);
  const accepted = submitted.changes.reduce((item, change) => recordReviewDecision(item, change.id, "Accepted", "", owner, at), submitted);
  const decided = decideReviewVersion(accepted, "Approved", "", owner, at);
  const next = createReviewIteration([decided], decided, "Next internal iteration", teamMember, at);
  assert.ok(decided.ownerDecision);
  assert.equal(next.ownerDecision, undefined);
  assert.equal(next.submitted, undefined);
  assert.deepEqual(next.decisions, {});
  assert.ok(next.audit.length > decided.audit.length);
});

test("old saved versions migrate without promoting earlier team decisions to Approver approval", () => {
  const legacy = structuredClone(submittedVersion());
  delete legacy.workflowSchema;
  delete legacy.audit;
  legacy.decisions = { price: { status: "Accepted", by: "Mariana Costa", at, reason: "Team reviewed" } };
  legacy.changes[0].countries[0].values[0].proposed = 123;
  const migrated = migrateReviewVersion(legacy);
  assert.equal(migrated.id, legacy.id);
  assert.deepEqual(migrated.changes, legacy.changes);
  assert.deepEqual(migrated.decisions, {});
  assert.ok(migrated.audit.some((entry) => entry.kind === "legacy-review"));
});

test("saved assumption metadata matches the latest edit, and every changed value matches its last event", () => {
  for (const item of initialReviewVersions()) {
    for (const change of item.changes) {
      const events = item.audit.filter((event) => event.kind === "assumption" && event.assumptionId === change.id).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
      const latest = events.at(-1);
      assert.ok(latest);
      assert.equal(latest.by, change.editor);
      assert.equal(latest.at, change.editedAt);
      assert.equal(latest.reason, change.reason);
      assert.ok(Date.parse(item.savedAt) >= Date.parse(latest.at));
      for (const country of getChangedCountries(change)) {
        const last = events.filter((event) => event.country === country.country).at(-1);
        assert.ok(last, country.country);
        assert.equal(country.values.find((value) => value.year === last.year).proposed, last.after);
      }
    }
    assert.ok(Date.parse(latestVersionActivity(item).at) >= Date.parse(item.savedAt));
  }
});

test("the demo edits several markets, not only Germany, and some edits apply to more than one market", () => {
  const latest = version(U3);
  const touched = new Set(latest.audit.filter((event) => event.kind === "assumption").map((event) => event.country));
  for (const market of ["Germany", "France", "United Kingdom", "Italy", "Spain"]) assert.ok(touched.has(market), market);
  assert.ok(version("sdz-edaravone:v2").audit.some((event) => event.country === "United Kingdom") && version("sdz-edaravone:v2").audit.some((event) => event.country === "Belgium"));
});

test("each edit knows its place in the sequence and which edit holds the current value", async () => {
  const { editSequence } = await import("./review-data.ts");
  const latest = version(U3);
  const events = latest.audit.filter((event) => event.assumptionId === "severity" && event.country === "Germany").sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const sequence = editSequence(latest.audit, "severity");
  const germany = events.map((event) => sequence.get(event.id));
  assert.deepEqual(germany.map((item) => item.current), [false, false, true]);
  assert.deepEqual(germany.slice(0, 2).map((item) => item.replacedBy), [germany[1].position, germany[2].position]);
  assert.ok(germany.every((item) => item.total === sequence.get(events[0].id).total));
  // France is edited in the same table but is its own group, numbered from 1, so Germany's sequence is not interrupted.
  const france = latest.audit.filter((event) => event.assumptionId === "severity" && event.country === "France").sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  assert.deepEqual(france.map((event) => [sequence.get(event.id).position, sequence.get(event.id).total, sequence.get(event.id).current]), [[1, 2, false], [2, 2, true]]);
  const { editGroups } = await import("./review-data.ts");
  assert.deepEqual(editGroups(latest.audit, "severity").map((group) => [group.countries.join(), group.period, group.edits.length]), [["Germany", "2027", 3], ["France", "2027", 2]]);
});

test("an unchanged country is not labelled as changed", () => {
  const change = structuredClone(REVIEW_FORECASTS[0].changes[0]);
  const spain = change.countries.find((country) => country.country === "Spain").values.find((value) => value.year === 2027);
  spain.proposed = spain.base;
  const changed = getChangedCountries(change).map((country) => country.country);
  assert.ok(changed.includes("Germany") && !changed.includes("Spain"));
  assert.deepEqual(getChangedCountries(change, "Spain"), []);
});

test("gross-to-net percentages cannot exceed 100 percent", () => {
  assert.equal(validateChange(assumption("gtn", 101)).length, 1);
});
import { FORECASTS, PORTFOLIO_NET_SALES, OUTPUTS, CYCLE } from './forecast-data.ts';
import { formatTimestamp } from './display.ts';

test('portfolio category totals reconcile to every product row and total net sales', () => {
  const last = PORTFOLIO_NET_SALES.at(-1);
  const total = FORECASTS.reduce((sum, forecast) => sum + forecast.netSales2031, 0);
  assert.equal(last.biosimilar + last.generic + last.glp + last.anti, total);
  assert.equal(total, 1739);
  assert.equal(OUTPUTS.base.at(-1).netSales, FORECASTS.find((forecast) => forecast.id === 'sdz-ustekinumab').netSales2031);
});

test('cycle days and progress match the displayed 6 November snapshot', () => {
  assert.equal(CYCLE.asOf, '6 November 2026');
  assert.equal(CYCLE.daysLeft, 14);
  assert.equal(CYCLE.pct, 72);
});

test('the same timestamp is displayed identically regardless of its source timezone', () => {
  assert.equal(formatTimestamp('03 Nov 2026, 14:30 BRT'), formatTimestamp('2026-11-03T17:30:00.000Z'));
  assert.equal(formatTimestamp('02 Nov 2026, 10:15 CET'), formatTimestamp('2026-11-02T09:15:00.000Z'));
  assert.equal(formatTimestamp('invalid'), 'Timestamp unavailable');
});

test("the latest edit is the working value and every earlier edit stays in the history", () => {
  const latest = version(U3);
  const severity = latest.assumptions.find((item) => item.id === "severity");
  const germany = replayTable(severity, latest.audit).find((row) => row.country === "Germany").cells.find((cell) => cell.year === 2027);
  assert.deepEqual([germany.base, germany.current, germany.edits], [20, 24, 3]);
  assert.equal(severity.countries[0].values.find((value) => value.year === 2027).proposed, germany.current);
  // Out-of-order storage does not change which edit is latest.
  const shuffled = [...latest.audit].reverse();
  assert.equal(replayTable(severity, shuffled).find((row) => row.country === "Germany").cells.find((cell) => cell.year === 2027).current, 24);
  const range = replayTable(latest.assumptions.find((item) => item.id === "prevalence"), latest.audit)[0].cells;
  assert.deepEqual(range.filter((cell) => cell.edits).map((cell) => cell.year), [2027, 2028, 2029, 2030, 2031]);
});

test("tables use the forecast's configured markets, periods and Forecast module order", () => {
  assert.deepEqual(REVIEW_MODULES.map((module) => module.label), ["Market Estimation", "Launch Details", "Demand & Revenue Estimation"]);
  const [ustekinumab, edaravone] = [version(U3), version("sdz-edaravone:v2")];
  assert.deepEqual(ustekinumab.assumptions[0].countries.map((country) => country.country), ["Germany", "France", "United Kingdom", "Italy", "Spain", "Belgium"]);
  assert.deepEqual(edaravone.assumptions[0].countries.map((country) => country.country), ["Germany", "United Kingdom", "Belgium"]);
  assert.ok(!edaravone.assumptions.some((item) => item.id === "originator-discount") && edaravone.assumptions.some((item) => item.id === "gm"));
  assert.equal(ustekinumab.assumptions.find((item) => item.id === "prevalence").countries[0].values.length, 9);
});

test("structural changes are recorded with rationale, change the scope and need Approver approval", () => {
  const versions = initialReviewVersions();
  const v3 = versions.find((item) => item.id === U3);
  const v1 = versions.find((item) => item.id === "sdz-ustekinumab:v1");
  assert.equal(versionScope(v3.forecastId, v3).markets.find((market) => market.country === "Belgium").type, "Primary");
  assert.equal(versionScope(v3.forecastId, v3).markets.some((market) => market.country === "Rest of Europe"), false);
  const base = versionScope(v3.forecastId, v1);
  assert.equal(base.markets.some((market) => market.country === "Belgium"), false);
  assert.equal(base.markets.some((market) => market.country === "Rest of Europe"), true);
  // Program stage uses the Forecast's options: L-3 in the Base, After L-3 once changed.
  assert.equal(base.programStage, "L-3");
  assert.equal(versionScope(v3.forecastId, v3).programStage, "After L-3");
  assert.equal(base.horizon, "5 years from launch");
  assert.deepEqual(base.scenarios, ["Base case", "Upside", "Downside"]);
  assert.deepEqual(base.markets.map((market) => [market.country, market.cluster, market.type]), GEOGRAPHY_MAPPING.filter((item) => item.country !== "Belgium").map((item) => [item.country, item.cluster, item.type]));
  const kinds = v3.structural.map((item) => item.kind);
  for (const kind of ["program-stage-changed", "market-added", "market-removed", "event-added", "event-removed", "channel-added", "channel-removed"]) assert.ok(kinds.includes(kind), kind);
  assert.ok(versions.find((item) => item.id === "sdz-ustekinumab:v2").structural.length < v3.structural.length);
  const draft = createReviewIteration(versions, v3, "Add Italy detail", teamMember, at);
  const input = { kind: "event-modified", module: "market", section: "Market events", subject: "IL-23 class label expansion", before: "+4.8%", after: "+4.0%", reason: "Revised impact" };
  assert.throws(() => recordStructuralChange(draft, { ...input, reason: " " }, teamMember, at), /rationale/);
  const next = recordStructuralChange(draft, input, teamMember, at);
  assert.equal(next.structural.length, draft.structural.length + 1);
  assert.equal(draft.structural.length, v3.structural.length);
  let submitted = submitReviewVersion(next, teamMember, at);
  const forecastApprover = { ...owner, name: REVIEW_FORECASTS[0].owner };
  for (const change of submitted.changes) submitted = recordReviewDecision(submitted, change.id, "Accepted", "", forecastApprover, at);
  assert.throws(() => decideReviewVersion(submitted, "Approved", "", forecastApprover, at), /structural/);
  for (const change of submitted.structural) submitted = recordReviewDecision(submitted, change.id, "Accepted", "", forecastApprover, at);
  assert.equal(decideReviewVersion(submitted, "Approved", "", forecastApprover, at).ownerDecision.status, "Approved");
  assert.equal(addReviewContribution(draft, "scope:geography", "Add the UK as primary", teamMember, at).contributions.length, 1);
});

test("versions number 1, 1.1, 1.2 until approval, then the approved version becomes 2", () => {
  const versions = initialReviewVersions().filter((item) => item.forecastId === "sdz-ustekinumab");
  const labels = versionLabels(versions);
  assert.deepEqual(versions.map((item) => labels[item.id]), ["1", "1.1", "1.2"]);
  assert.equal(derivedFromVersion(versions[2], versions).id, versions[0].id);
  assert.equal(derivedFromVersion(versions[1], versions).id, versions[0].id);
  assert.equal(derivedFromVersion(versions[0], versions), undefined);
  const approved = versions.map((item, index) => index === 2 ? { ...item, ownerDecision: { status: "Approved", by: "Approver", at: "2026-11-05T09:00:00.000Z", reason: "" } } : item);
  assert.equal(versionLabels(approved)[versions[2].id], "2");
  assert.equal(versionLabels([...approved, { ...versions[2], id: "x", number: 4, ownerDecision: undefined }])["x"], "2.1");
  const kinds = STRUCTURAL_CATEGORIES.flatMap((category) => category.kinds);
  for (const change of versions[2].structural) assert.ok(kinds.includes(change.kind), change.kind);
});

test("each structural change is classed as added, removed or modified", async () => {
  const { structuralNature } = await import("./review-data.ts");
  const nature = Object.fromEntries(version(U3).structural.map((item) => [item.kind, structuralNature(item.kind)]));
  assert.deepEqual(nature, { "program-stage-changed": "modified", "market-added": "added", "market-removed": "removed", "event-added": "added", "event-removed": "removed", "channel-added": "added", "channel-removed": "removed" });
  assert.equal(structuralNature("market-promoted"), "modified");
});

test("modified events are changed parameters; added and removed events are structural changes", () => {
  const latest = version(U3);
  const ids = latest.assumptions.map((item) => item.id);
  assert.ok(!ids.includes("event-guideline-year") && !ids.includes("event-guideline-impact"), "removed event has no tables");
  assert.ok(ids.includes("event-entrant-year") && ids.includes("event-entrant-impact"), "added event has tables");
  assert.deepEqual(latest.changes.filter((item) => item.group === "Market events").map((item) => item.id).sort(), ["event-il23-impact", "event-il23-year", "event-tyk2-impact"]);
  const subjects = latest.structural.filter((item) => item.section === "Market events").map((item) => [item.kind, item.subject]);
  assert.deepEqual(subjects, [["event-added", "New ustekinumab biosimilar entrant"], ["event-removed", "Guideline update: earlier biologic use"]]);
  assert.ok(latest.changes.every((item) => validateChange(item).length === 0));
  assert.equal(validateChange({ ...assumption("impact", -1.4) }).length, 0);
  assert.equal(validateChange({ ...assumption("impact", -101) }).length, 1);
});

test("an edit made to several markets at once is shown once, with every market it applied to", async () => {
  const { batchEvents, assumptionEvents } = await import("./review-data.ts");
  const latest = version(U3);
  const tender = assumptionEvents(latest.audit, "segment-tender");
  assert.equal(tender.length, 5);
  const batches = batchEvents(tender);
  assert.equal(batches.length, 1);
  assert.deepEqual(batches[0].countries, ["Germany", "France", "United Kingdom", "Italy", "Spain"]);
  // Separate edits to one value stay separate: Germany 3, France 2.
  assert.equal(batchEvents(assumptionEvents(latest.audit, "severity")).length, 5);
  assert.equal(batchEvents(assumptionEvents(latest.audit, "severity").filter((event) => event.country === "Germany")).length, 3);
});

test("the Activity log, its tab count and the Changes tab report the same numbers", async () => {
  const { activitySummary, batchEvents, assumptionEvents } = await import("./review-data.ts");
  for (const item of initialReviewVersions()) {
    const summary = activitySummary(item);
    const perParameter = item.assumptions.reduce((total, change) => total + batchEvents(assumptionEvents(item.audit, change.id)).length, 0);
    assert.equal(summary.inputs, perParameter, item.id);
    assert.equal(summary.structural, item.structural.length);
    assert.equal(summary.total, summary.inputs + summary.structural + summary.notes + summary.workflow);
  }
  const latest = activitySummary(version(U3));
  assert.deepEqual([latest.inputs, latest.structural, latest.total], [30, 7, 37]);
  assert.ok(latest.total < version(U3).audit.length + version(U3).structural.length, "the raw event count is higher because multi-market edits are stored per market");
});

test("a new entrant (market, event or channel added in this version) has no modifications", () => {
  const latest = version(U3);
  const added = latest.structural.filter((item) => ["market-added", "event-added", "channel-added"].includes(item.kind));
  assert.ok(added.length >= 3);
  for (const entrant of added) {
    const touched = latest.audit.filter((event) => event.kind === "assumption" && (event.country === entrant.market && entrant.kind === "market-added" || entrant.parameterIds?.includes(event.assumptionId)));
    assert.equal(touched.length, 0, entrant.subject);
    for (const id of entrant.parameterIds ?? []) assert.ok(latest.assumptions.some((item) => item.id === id), id);
  }
  const draft = createReviewIteration(initialReviewVersions(), latest, "Try editing new entrants", teamMember, at);
  assert.throws(() => recordAssumptionChange(draft, "severity", "Belgium", 2027, 22, "Not allowed", teamMember, at), /Belgium was added in this version/);
  assert.throws(() => recordAssumptionChange(draft, "event-entrant-impact", "All markets", 2027, -2, "Not allowed", teamMember, at), /New ustekinumab biosimilar entrant was added/);
  assert.throws(() => recordAssumptionChange(draft, "segment-specialty", "Germany", 2027, 5, "Not allowed", teamMember, at), /Specialty pharmacy was added/);
  assert.equal(recordAssumptionChange(draft, "severity", "Spain", 2027, 21, "Existing markets can be edited", teamMember, at).audit.at(-1).country, "Spain");
});

test("the same cells can be edited twice with different ranges: Italy prevalence 2027–2031, then 2029–2031", async () => {
  const { editGroups, editSequence, groupSegments } = await import("./review-data.ts");
  const latest = version(U3);
  const prevalence = latest.assumptions.find((item) => item.id === "prevalence");
  const italy = replayTable(prevalence, latest.audit).find((row) => row.country === "Italy").cells;
  // 2027–2028 keep the first edit; 2029–2031 were edited twice and the second edit wins.
  assert.deepEqual(italy.filter((cell) => cell.year < 2027).map((cell) => [cell.edits, cell.current]), Array(4).fill([0, 1.6]));
  assert.deepEqual(italy.filter((cell) => cell.year >= 2027 && cell.year <= 2028).map((cell) => [cell.base, cell.current, cell.edits]), Array(2).fill([1.6, 1.7, 1]));
  assert.deepEqual(italy.filter((cell) => cell.year >= 2029).map((cell) => [cell.base, cell.current, cell.edits]), Array(3).fill([1.6, 1.9, 2]));
  const group = editGroups(latest.audit, "prevalence").find((item) => item.countries.join() === "Italy");
  assert.equal(group.edits.length, 2);
  assert.equal(group.period, "2027–2031");
  assert.deepEqual(groupSegments(group).map((segment) => [segment.label, segment.path, segment.edits]), [["2027–2028", [1.6, 1.7], [1]], ["2029–2031", [1.6, 1.7, 1.9], [1, 2]]]);
  assert.deepEqual(groupSegments(group).map((segment) => segment.years), [[2027, 2028], [2029, 2030, 2031]]);
  const sequence = editSequence(latest.audit, "prevalence");
  const [first, second] = group.edits.map(({ event }) => sequence.get(event.id));
  assert.deepEqual([first.position, first.current, first.replacedBy, first.partial], [1, true, 2, { holds: "2027–2028", replaced: "2029–2031" }]);
  assert.deepEqual([second.position, second.current, second.replacedBy, second.partial], [2, true, undefined, undefined]);
  // Germany is a separate group.
  assert.equal(editGroups(latest.audit, "prevalence").length, 2);
});

test("an addition shows the values it brings and a removal the values it takes away", async () => {
  const { structuralValues, formatCell } = await import("./review-data.ts");
  const latest = version(U3);
  const base = REVIEW_FORECASTS[0].baseModel;
  const find = (kind) => latest.structural.find((item) => item.kind === kind && (kind !== "event-added" || true));
  const flatten = (values) => Object.fromEntries(values.sections.flatMap((entry) => entry.items.map((item) => [item.label, item.value])));
  // New market: its starting values, which have no counterpart in the parent version.
  const belgium = flatten(structuralValues(find("market-added"), latest.assumptions, base));
  assert.equal(belgium["Total population"], "13.4 m");
  assert.equal(belgium["Originator price"], "1,180 USD/unit");
  assert.equal(belgium["Biologic-eligible"], "70%");
  assert.equal(belgium["Launch date"], "Mar 2027");
  assert.equal(belgium["Retail"], "18% in 2026, 16% in 2027–2031");
  assert.equal(belgium["Specialty pharmacy"], "4% in 2027–2031");
  assert.equal(belgium["Biosimilar penetration"], "6% → 15% → 24% → 30% → 33% (2027–2031)");
  assert.equal(belgium["Moderate-to-severe"], "20%");
  // New event and new channel.
  const entrant = flatten(structuralValues(find("event-added"), latest.assumptions, base));
  assert.deepEqual(entrant, { "Year": "2028", "Volume impact": "-1.8%" });
  assert.deepEqual(flatten(structuralValues(find("channel-added"), latest.assumptions, base)), { "Specialty pharmacy (every market)": "4% in 2027–2031" });
  // Removals show the parent version's values.
  assert.deepEqual(flatten(structuralValues(find("event-removed"), latest.assumptions, base)), { "Year": "2028", "Volume impact": "2.1%" });
  assert.deepEqual(flatten(structuralValues(find("channel-removed"), latest.assumptions, base)), { "Non-tender (every market)": "12%" });
  assert.equal(structuralValues(find("market-removed"), latest.assumptions, base), undefined);
  assert.equal(formatCell("2027-03-01", "date"), "Mar 2027");
});

test("each market event has a type, so events read as separate items", async () => {
  const { EVENT_META } = await import("./review-data.ts");
  assert.deepEqual(Object.values(EVENT_META).map((event) => event.type), ["Loss of exclusivity", "Label expansion", "Guideline", "Competitive entry", "Competitive entry"]);
});
