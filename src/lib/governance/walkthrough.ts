// Guided walkthrough: a forecast told as a cross-persona story, either the full lifecycle (Initial, Before L-3,
// After L-3) or just the After L-3 update cycle. Each beat names who acts,
// what they do, and who they hand off to. "perform" is what the "Do it for me" button executes; the
// beat is complete when the case reaches `after` (or the custom condition), whichever way it was done.

import type { ActorId } from "./flow";
import type { GovCase } from "./engine";

export const WALKTHROUGH_FORECAST = "sdz-liraglutide";

export type Perform =
  | { kind: "act"; actionId: string; note?: string; days?: number; fill?: boolean }
  | { kind: "confirm"; side: "global" | "region"; note: string }
  | { kind: "advance"; days: number }
  /** Raise an update request from idle (starts B1 or A1). */
  | { kind: "start" }
  /** A0: L-3 reached, the Assumption Reviewer role passes to Region. */
  | { kind: "l3" }
  /** Fill the current screen only; the story continues once the data is valid (used where the next beat submits). */
  | { kind: "fill" }
  /** Q1: the Forecast Owner agrees (or modifies) the due date the Country team proposed. */
  | { kind: "deadline"; days: number; note: string };

export type Beat = {
  id: string;
  /** Step id on the SME chart, shown as a chip. */
  step?: string;
  actor: ActorId;
  title: string;
  /** What this person sees and does. */
  story: string;
  /** What to look at on the page while this beat is active. */
  lookAt?: string;
  /** Who this hands off to, in plain words. */
  handoff?: string;
  perform?: Perform;
  done?: (c: GovCase) => boolean;
  /** SME answer touched by this beat. */
  query?: string;
};

const noRejected = (c: GovCase) => !Object.values(c.review).some((m) => Object.values(m).some((r) => r.status === "rejected"));
const hasEvidencedChanges = (c: GovCase) => {
  const rows = Object.values(c.proposals).flatMap((m) => Object.entries(m)).filter(([id, p]) => p.value !== c.assumptions[id]);
  return rows.length > 0 && rows.every(([, p]) => p.evidence.trim());
};

export const AFTER_BEATS: Beat[] = [
  {
    id: "b1", step: "A1", actor: "stakeholders",
    title: "A launch slips, and someone raises an update request",
    story: "Thomas Richter (Launch Management) learns the regulatory launch milestone moved by two months. As an authorised Requestor he can request a forecast update; he cannot change the forecast himself.",
    lookAt: "The update-request form: trigger, what changed, affected assumptions and evidence. Requestors can ask, not edit.",
    handoff: "Hands off to the Forecast Owner, who decides whether an update is needed.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "A2",
  },
  {
    id: "b2", step: "A2", actor: "accountable",
    title: "The Forecast Owner decides: update or confirm as is",
    story: "Nalina Sen holds the Forecast Owner role (a role, not a person). She says yes, an update is needed. Had she said no, the cycle would end here with the reason recorded and no new version.",
    lookAt: "The decision screen shows the request and asks for a justification. On the right: Region now holds Assumption Reviewer because we are after L-3.",
    handoff: "Hands off to the CoE for the central baseline.",
    perform: { kind: "act", actionId: "yes" },
    done: (c) => c.stepId === "A4",
  },
  {
    id: "b3", step: "A4", actor: "fc-coe",
    title: "CoE sets the central baseline, and Countries are notified automatically",
    story: "Dr. Gaurav Verma's team fixes the starting point for this cycle: the current Source of Truth. When the baseline is set, Athena notifies the countries in scope by itself, creates the Country Assumption Editor Lead role for each, and gives each Country team a local copy that auto-saves until submission.",
    lookAt: "The baseline screen lists every assumption. After you submit, the role holders and the response date appear on the right.",
    handoff: "Hands off to Region.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "A5",
  },
  {
    id: "b3a", step: "A5", actor: "region",
    title: "Region assesses the impact",
    story: "Marcus Lindner holds the Assumption Reviewer role for Region from L-3. Region is the first point of contact for Countries, so he assesses what the update means for his markets before anything goes to the Country teams.",
    lookAt: "A short impact assessment, recorded in the audit trail.",
    handoff: "Region decides whether Country input is needed.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "A6",
  },
  {
    id: "b3b", step: "A6", actor: "region",
    title: "Region decides: is Country input required?",
    story: "Marcus says yes: tender timing differs by country, so the Country teams need to input. Had he said no, the update would have gone straight to technical QA and then to SANITY.",
    lookAt: "Two choices, with a reason that is recorded either way.",
    handoff: "Hands off to the Country team (Co-leads).",
    perform: { kind: "act", actionId: "yes" },
    done: (c) => c.stepId === "A7",
  },
  {
    id: "b4", step: "A7", actor: "country-colead",
    title: "The Country team records SME input and proposes the due date",
    story: "Matteo Rossi, a Co-lead, records which SMEs were consulted and what they said. The requester sets the deadline: the Country team proposes a response date (7 days here), and the Forecast Owner can negotiate it.",
    lookAt: "SMEs consulted, their input, and the proposed due date.",
    handoff: "The Country team moves on to editing; the Forecast Owner can negotiate the date.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "A8",
  },
  {
    id: "b5", actor: "accountable",
    title: "The Forecast Owner agrees the response date",
    story: "Nalina can modify or negotiate the date the Country team proposed. SMEs need more time, so she agrees 8 days. The reminders and escalation now follow the agreed date.",
    lookAt: "Global–Country interaction card: the date shows who proposed it and who agreed it.",
    perform: { kind: "deadline", days: 8, note: "Agreed 8 days to give the SMEs time" },
    done: (c) => !!c.deadline && c.deadline.dueDay - c.deadline.setDay === 8 && !!c.deadline.agreedBy,
  },
  {
    id: "b6", actor: "accountable",
    title: "Time passes: automated reminders fire",
    story: "Five days go by with no submission. The system sends the D-3 reminder to the Country team. If the date passed with nothing received, a D+1 escalation would go to the designated stakeholder, and the missed deadline, escalation date, recipient and delay would be logged for the audit trail.",
    lookAt: "Global–Country interaction card: D-3 turns gold. Audit trail: the reminder is logged.",
    perform: { kind: "advance", days: 5 },
    done: (c) => !!c.deadline?.remindersSent.includes(3),
  },
  {
    id: "b7", step: "A8", actor: "country-colead",
    title: "Co-leads edit the assumptions in their local country copy",
    story: "Matteo changes the assumptions that differ in his market (hospital tender discount, channel mix) and attaches evidence. Changes auto-save, and he can compare versions and scenarios at any time before submitting. He cannot submit: that is not his in this demo (open query Q8).",
    lookAt: "The local copy editor, the version and scenario comparison, and the net-sales bridge.",
    handoff: "Hands to the Country Editor Lead to submit.",
    perform: { kind: "fill" },
    done: hasEvidencedChanges,
  },
  {
    id: "b8", step: "A8", actor: "country",
    title: "Only the Editor Lead submits to Region",
    story: "Claire Dupont, the Editor Lead, submits the Country team's assumptions to the Assumption Reviewer. In this version only the Lead submits; the Country group model, where any Co-lead can, follows after M1. Switch 'Acting as' to Country Co-lead to see Submit turn off, or flip Q8 on the SME answers page.",
    lookAt: "Submit to Region on the editor screen, and the yellow Q8 note.",
    handoff: "Hands off to the Assumption Reviewer, held by Region.",
    query: "Q8",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "A9",
  },
  {
    id: "b9", step: "A9", actor: "region",
    title: "Region reviews and rejects: back to the Country team",
    story: "Marcus Lindner holds the Assumption Reviewer role from L-3. He rejects the first submission because the tender-discount change lacks evidence. A rationale is required, and the submission goes back to the Country team.",
    lookAt: "Review screen: each assumption has Accept / Reject and a comment. One rejection sends the whole submission back; the rationale is recorded.",
    handoff: "Back to the Country team.",
    perform: { kind: "act", actionId: "reject", note: "Tender discount change lacks evidence; please attach the tender dossier" },
    done: (c) => c.stepId === "A8",
  },
  {
    id: "b10", step: "A8", actor: "country-colead",
    title: "Co-leads revise with the evidence",
    story: "Matteo attaches the tender dossier and updates the assumption again.",
    perform: { kind: "fill" },
    done: (c) => c.stepId === "A8" && noRejected(c) && hasEvidencedChanges(c),
  },
  {
    id: "b11", step: "A8", actor: "country",
    title: "The Lead submits again",
    story: "Claire submits the revised assumptions back to Region.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "A9",
  },
  {
    id: "b12", step: "A9", actor: "region",
    title: "Region accepts",
    story: "With the evidence in place, Marcus accepts. Region's review is done; the technical check comes next.",
    handoff: "Hands off to the CoE for technical QA.",
    perform: { kind: "act", actionId: "accept" },
    done: (c) => c.stepId === "A10",
  },
  {
    id: "b13", step: "A10", actor: "fc-coe",
    title: "CoE validates the inputs and consolidates",
    story: "Dr. Verma's team runs technical QA on the accepted assumptions and consolidates the global view.",
    handoff: "Hands off to Global and Region for the handshake.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "A11",
  },
  {
    id: "b14", step: "A11", actor: "accountable",
    title: "Handshake, button one: Global confirms",
    story: "Nalina reviews the consolidated view and confirms for Global, with a rationale. Alignment is required: both sides must confirm before anything is published, and a common baseline is kept from the Global and Regional perspectives.",
    lookAt: "Two-button handshake. The left card is yours; the right one belongs to Region.",
    perform: { kind: "confirm", side: "global", note: "Consolidated view looks right; launch delay reflected" },
    done: (c) => c.handshake.global,
  },
  {
    id: "b15", step: "A12", actor: "region",
    title: "Handshake, button two: Region confirms",
    story: "Marcus confirms for Region with his own rationale. Athena records both confirmations. The aligned version is pushed to SANITY as the new Source of Truth. The alignment conversation itself still happens offline for now.",
    lookAt: "Both cards turn green, then the new version is published with its net sales.",
    handoff: "The aligned version is pushed to SANITY automatically.",
    perform: { kind: "confirm", side: "region", note: "Agree with the consolidated view" },
    done: (c) => c.stepId === "A13",
  },
  {
    id: "b16", step: "A13", actor: "accountable",
    title: "Region and Countries are notified; the version is pushed to SANITY",
    story: "Nalina notifies Region and Countries of the outcome. The aligned version and its scenarios (baseline, upside, downside) are then pushed to SANITY for leadership review. This version is the baseline for the next update cycle.",
    lookAt: "Versions card: the new version is the Source of Truth, with its scenarios and the date it was pushed to SANITY.",
    handoff: "Cycle complete.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === null,
  },
];

export const INITIAL_BEATS: Beat[] = [
  {
    id: "i1", step: "I1", actor: "accountable",
    title: "A new forecast is requested",
    story: "Nalina Sen's CCO team asks for a global forecast for SDZ-Liraglutide: its CCO Platform and Product Source, where it will launch and why. Everything the CoE builds starts from this request.",
    lookAt: "The create-forecast request: geographies in scope, target launch and the business rationale.",
    handoff: "Hands off to the CCO to name the Owner and Co-owner.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "I2",
  },
  {
    id: "i2", step: "I2", actor: "accountable",
    title: "The Owner and Co-owner are named",
    story: "The CCO names who is accountable (the Forecast Owner) and who builds and maintains the forecast (the CoE / Co-owners, for primary and bulk-up markets). These are roles held by people, not job titles.",
    lookAt: "Once submitted, the role holders on the right update.",
    handoff: "Hands off to the CoE.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "I3",
  },
  {
    id: "i3", step: "I3", actor: "fc-coe",
    title: "The CoE checks the evidence before building",
    story: "Dr. Gaurav Verma's team checks which data exists and what is missing, and chooses the method. Anything marked 'SME needed' will be taken to an SME, rather than asking SMEs for things that can be sourced.",
    lookAt: "Status for each data item, and the method.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "I4",
  },
  {
    id: "i4", step: "I4", actor: "fc-coe",
    title: "The CoE generates the forecast",
    story: "The CoE generates the forecast (P50 with P10 to P90 ranges) from the assumptions and runs technical QA before the Owner sees anything.",
    lookAt: "The fan chart and P10 / P50 / P90 year table appear once the forecast is generated.",
    handoff: "Hands off to the Forecast Owner.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "I5",
  },
  {
    id: "i5", step: "I5", actor: "accountable",
    title: "The Owner reviews and picks three scenarios",
    story: "Nalina checks strategic fit and selects the three scenarios to carry forward for planning.",
    lookAt: "Scenario cards with 2031 net sales for each, and the scenario chart.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "I6",
  },
  {
    id: "i6", step: "I6", actor: "accountable",
    title: "The Owner approves: V1 is pushed to SANITY",
    story: "Approving marks the version final. V1 becomes the Source of Truth and is pushed to SANITY together with its scenarios. Drafts stay in Athena.",
    lookAt: "The handoff shows the automatic push to SANITY.",
    perform: { kind: "act", actionId: "approve" },
    done: (c) => c.version >= 1 && c.stepId === null,
  },
];

export const BEFORE_BEATS: Beat[] = [
  {
    id: "bs", step: "B1", actor: "stakeholders",
    title: "A yearly update is triggered",
    story: "Before L-3 the forecast is updated yearly or when an event happens. Thomas Richter (Business Development) raises a request because a licensing term changed. Nobody at Region or Country level is involved yet.",
    perform: { kind: "start" },
    done: (c) => c.stepId === "B1",
  },
  {
    id: "bb1", step: "B1", actor: "stakeholders",
    title: "The request says what changed",
    story: "Thomas describes the trigger and the evidence. He can ask for an update but cannot change the forecast.",
    handoff: "Hands off to the Forecast Owner.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "B2",
  },
  {
    id: "bb2", step: "B2", actor: "accountable",
    title: "The Owner decides: update or confirm as is",
    story: "Nalina decides an update is needed. Had she said no, the forecast would be confirmed as is with the reason recorded and no new version.",
    perform: { kind: "act", actionId: "yes" },
    done: (c) => c.stepId === "B4",
  },
  {
    id: "bb4", step: "B4", actor: "fc-coe",
    title: "The CoE updates the forecast",
    story: "The Co-owner changes the global assumptions that moved and gives a reason for each, seeing the effect on 2031 net sales as they go.",
    lookAt: "Each change has a reason and an effect on net sales; the bridge chart shows the total.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "B5",
  },
  {
    id: "bb5", step: "B5", actor: "fc-coe",
    title: "Technical QA must pass",
    story: "The CoE consolidates the update, re-runs scenarios and runs the model checks. Every check must pass before the Owner reviews.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "B6",
  },
  {
    id: "bb6", step: "B6", actor: "accountable",
    title: "The Owner reviews the change",
    story: "Nalina sees what the CoE changed and what it does to the numbers, and picks the three scenarios again. She could ask Region for input here, when the criteria are met.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "B7",
  },
  {
    id: "bb7", step: "B7", actor: "accountable",
    title: "The Owner approves: V2 is pushed to SANITY",
    story: "A new final version replaces V1 as the Source of Truth and is pushed to SANITY. There is no Global and Region handshake before L-3: Region involvement as reviewer begins after L-3, and before that it is criteria based.",
    perform: { kind: "act", actionId: "approve" },
    done: (c) => c.version >= 2 && c.stepId === null,
  },
];

export const L3_BEATS: Beat[] = [
  {
    id: "l3", step: "A0", actor: "accountable",
    title: "L-3 is reached: Region becomes the reviewer",
    story: "At L-3, the first key country launch, the Assumption Reviewer role passes from Global holders to someone from Region. From here Countries and Region take part, and Global can still challenge at every stage.",
    lookAt: "The role holders on the right: Assumption Reviewer changes to Marcus Lindner (Region).",
    perform: { kind: "l3" },
    done: (c) => c.lifecycle === "afterL3",
  },
  {
    id: "as", step: "A1", actor: "stakeholders",
    title: "A new request opens the Country cycle",
    story: "The next update is After L-3, so it goes through Countries. Thomas raises the request that starts that cycle.",
    perform: { kind: "start" },
    done: (c) => c.stepId === "A1",
  },
];

export type WalkMode = "full" | "after";

export function beatsFor(mode: WalkMode): Beat[] {
  return mode === "full" ? [...INITIAL_BEATS, ...BEFORE_BEATS, ...L3_BEATS, ...AFTER_BEATS] : AFTER_BEATS;
}

/** Distinct actors in order of first appearance, for the "cast" strip. */
export function castOf(beats: Beat[]): ActorId[] {
  return [...new Set(beats.map((b) => b.actor))];
}
