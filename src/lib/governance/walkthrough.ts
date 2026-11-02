// Guided walkthrough: one After L-3 update cycle told as a cross-persona story. Each beat names who acts,
// what they do, and who they hand off to. "perform" is what the "Do it for me" button executes; the
// beat is complete when the case reaches `after` (or the custom condition), whichever way it was done.

import type { ActorId } from "./flow";
import type { GovCase } from "./engine";

export const WALKTHROUGH_FORECAST = "sdz-liraglutide";

export type Perform =
  | { kind: "act"; actionId: string; note?: string; days?: number }
  | { kind: "confirm"; side: "global" | "region"; note: string }
  | { kind: "advance"; days: number };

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
  /** Open query touched by this beat. */
  query?: string;
};

export const BEATS: Beat[] = [
  {
    id: "b1", step: "A1", actor: "stakeholders",
    title: "A launch slips, and someone raises an update request",
    story: "Thomas Richter (Launch Management) learns the regulatory launch milestone moved by two months. As an authorised stakeholder he can request a forecast update; he cannot change the forecast himself.",
    lookAt: "Action panel: you are acting as the Cross-Functional Stakeholder, so only the A1 request is open to you.",
    handoff: "Hands off to the Forecast Owner, who decides whether an update is needed.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "A1b",
  },
  {
    id: "b2", step: "A1b", actor: "accountable",
    title: "The Forecast Owner decides: update or confirm as is",
    story: "Nalina Sen holds the Forecast Owner role (a role, not a person). She says yes, an update is needed. Had she said no, the cycle would end here with the reason recorded and no new version.",
    lookAt: "Platform role holders card: Nalina holds Forecast Owner. Region now holds Assumption Owner & Reviewer because we are after L-3.",
    handoff: "Hands off to the CoE for the central baseline.",
    perform: { kind: "act", actionId: "yes" },
    done: (c) => c.stepId === "A3",
  },
  {
    id: "b3", step: "A3", actor: "fc-coe",
    title: "CoE sets the central baseline",
    story: "Dr. Gaurav Verma's team takes the current Source of Truth as the starting point for this cycle, so Countries are changing a known version, not a moving target.",
    lookAt: "Versions & SANITY card: the latest pushed version is the Source of Truth and the baseline.",
    handoff: "Hands back to the Forecast Owner to notify Countries.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "A4",
  },
  {
    id: "b4", step: "A4", actor: "accountable",
    title: "Notify Countries: this replaces the kickoff meeting",
    story: "In one step Nalina notifies Countries, creates the Country Assumption Editor Lead role, and records how long Countries and Global have to give new assumptions (7 days here).",
    lookAt: "Role holders card: the Country Editor Lead and Co-leads are now assigned. Global–Country interaction card: the due date appears.",
    handoff: "Hands off to the Country Assumption Editor Lead.",
    query: "Q1",
    perform: { kind: "act", actionId: "next", note: "Please submit local assumptions within the window", days: 7 },
    done: (c) => c.stepId === "A5",
  },
  {
    id: "b5", step: "A5", actor: "country",
    title: "The Country Editor Lead shares the forecast with the Co-leads",
    story: "Claire Dupont (Germany) is the Lead. She receives the forecast and passes it to the Co-leads who will work on it, consulting country SMEs.",
    lookAt: "Flow diagram: the work has moved from the Global lanes down into the Country lanes.",
    handoff: "Hands off to the Country Co-leads.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "A6",
  },
  {
    id: "b6", actor: "accountable",
    title: "Time passes: automated reminders fire",
    story: "Five days go by with no input. The system sends D-3 and D-2 reminders to the Lead and Co-leads. If the due date passed with nothing received, a D+1 escalation would go to the designated stakeholder, and the missed deadline, escalation date, recipient and delay would be logged for the audit trail.",
    lookAt: "Global–Country interaction card: D-3 and D-2 turn gold. Audit trail: the reminders are logged.",
    perform: { kind: "advance", days: 5 },
    done: (c) => !!c.deadline?.remindersSent.includes(2),
  },
  {
    id: "b7", step: "A6", actor: "country-colead",
    title: "Co-leads update the assumptions in the shared file",
    story: "Matteo Rossi, a Co-lead, updates the assumptions (hospital tender discount, channel mix) in the shared file, with SMEs consulted. Try the action panel: a Co-lead can update, but the push in the next beat is not his.",
    lookAt: "Action panel: 'Assumptions updated'.",
    handoff: "Hands to the Editor Lead to push.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "A7",
  },
  {
    id: "b8", step: "A7", actor: "country",
    title: "Only the Lead can push to the Assumption Owner & Reviewer",
    story: "Claire pushes the updated assumptions for review. Open query Q8 asks whether any Co-lead may push; the demo assumes only the Lead. Switch 'Acting as' to Country Co-lead to see the button disappear, or flip Q8 on the Open queries page.",
    lookAt: "Action panel and the yellow Q8 note on step A7.",
    handoff: "Hands off to the Assumption Owner & Reviewer, held by Region.",
    query: "Q8",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "A8",
  },
  {
    id: "b9", step: "A8", actor: "region",
    title: "Region reviews and rejects: back to the Co-leads",
    story: "Marcus Lindner holds the Assumption Owner & Reviewer role from L-3. He rejects the first push because the tender-discount change lacks evidence. A rationale is required, and the change goes back to the Co-leads.",
    lookAt: "Flow diagram: the dashed 'reject → revise' arrow back to A6. Audit trail: the rationale.",
    handoff: "Back to the Co-leads.",
    perform: { kind: "act", actionId: "reject", note: "Tender discount change lacks evidence; please attach the tender dossier" },
    done: (c) => c.stepId === "A6",
  },
  {
    id: "b10", step: "A6", actor: "country-colead",
    title: "Co-leads revise with the evidence",
    story: "The Co-lead attaches the tender dossier and updates the assumption again.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "A7",
  },
  {
    id: "b11", step: "A7", actor: "country",
    title: "The Lead pushes again",
    story: "Claire pushes the revised assumptions back to Region.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "A8",
  },
  {
    id: "b12", step: "A8", actor: "region",
    title: "Region accepts",
    story: "With the evidence in place, Marcus accepts. Region's review is done; the technical check comes next.",
    handoff: "Hands off to the CoE for technical QA.",
    perform: { kind: "act", actionId: "accept" },
    done: (c) => c.stepId === "A9",
  },
  {
    id: "b13", step: "A9", actor: "fc-coe",
    title: "CoE validates the inputs and consolidates",
    story: "Dr. Verma's team runs technical QA on the accepted assumptions and consolidates the global view.",
    handoff: "Hands off to Global and Region for the handshake.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === "A10",
  },
  {
    id: "b14", step: "A10", actor: "accountable",
    title: "Handshake, button one: Global confirms",
    story: "Nalina reviews the consolidated view and confirms for Global, with a rationale. Global can still challenge or edit at this point.",
    lookAt: "Two-button handshake panel. The left button is yours; the right one belongs to Region.",
    query: "Q5",
    perform: { kind: "confirm", side: "global", note: "Consolidated view looks right; launch delay reflected" },
    done: (c) => c.handshake.global,
  },
  {
    id: "b15", step: "A11", actor: "region",
    title: "Handshake, button two: Region confirms",
    story: "Marcus confirms for Region with his own rationale. Athena records both confirmations and both rationales. The alignment conversation itself still happens offline for now. If they could not agree, query Q5 asks who decides.",
    lookAt: "Both buttons turn green, then Vn+1 is pushed to SANITY.",
    handoff: "Vn+1 goes to SANITY automatically.",
    query: "Q5",
    perform: { kind: "confirm", side: "region", note: "Agree with the consolidated view" },
    done: (c) => c.stepId === "A13",
  },
  {
    id: "b16", step: "A13", actor: "accountable",
    title: "Vn+1 is the new Source of Truth; Region and Countries are notified",
    story: "Only the final version went to SANITY; the drafts stayed in Athena. Nalina notifies Region and Countries of the outcome. This new version is the baseline for the next update cycle.",
    lookAt: "Versions & SANITY card: the new version is marked Source of Truth.",
    handoff: "Cycle complete.",
    perform: { kind: "act", actionId: "next" },
    done: (c) => c.stepId === null,
  },
];

/** Distinct actors in order of first appearance, for the "cast" strip. */
export const CAST: ActorId[] = [...new Set(BEATS.map((b) => b.actor))];
