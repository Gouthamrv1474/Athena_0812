// Queries from "Roles, Rules & Queries" (section C of the SME workbook, WS2 Unified Framework V-4-11). The SMEs have
// answered all of them (Q8 is closed on an agreed assumption). Each entry keeps the question, the SME answer in their words, and how the demo applies it.
// Follow-ups at the bottom are the things we had to interpret and want the SMEs to confirm.

export type QueryStatus = "Answered" | "Open";

export type OpenQuery = {
  id: string;
  title: string;
  question: string;
  status: QueryStatus;
  /** The SME answer, as written in the workbook. */
  answer?: string;
  /** Flow step(s) where the query shows up on the SME chart. */
  shownAt: string[];
  /** What the demo does (for open queries: the assumption it runs on until answered). */
  inDemo: string;
  /** Key in GovSettings if the demo can toggle it. */
  setting?: "q8";
};

export const OPEN_QUERIES: OpenQuery[] = [
  {
    id: "Q1",
    title: "Time window for Countries and Global",
    question: "Time window for Countries and Global to give new assumptions: fixed per archetype, or set by the Owner at the time of notifying?",
    status: "Answered",
    answer: "The requester (Country team or Region) primarily sets the required deadline. The Forecast Owner can modify or negotiate the deadline.",
    shownAt: ["A4a", "A7"],
    inDemo: "Countries are notified automatically with a default window. The Country team proposes the response date at A7 (Country SME inputs); the Forecast Owner can agree or change it from the Global–Country interaction card. Reminders and escalation follow the agreed date.",
  },
  {
    id: "Q2",
    title: "Archetype names",
    question: "Archetype names: sheets are named Bio, GLP-1, In-house Gx, Cross-regional BD (from the earlier notes). Confirm the four archetypes.",
    status: "Answered",
    answer: "Do not use the term Archetype. Use CCO Platform for Biosimilars, Generics and AI, with Generics and AI following the same process. Use Product Source for In-house and BD projects.",
    shownAt: [],
    inDemo: "\"Archetype\" is gone. Every project has a CCO Platform (Biosimilars, GLP-1, Generics and AI) and a Product Source (In-house, BD), set on the create-forecast request and shown in the case log. The profile sheets are still blank, so every project follows the skeleton.",
  },
  {
    id: "Q3",
    title: "L-1 vs L-3",
    question: "Message said 'post L-1 when countries are notified…'. Read as L-3. Confirm.",
    status: "Answered",
    answer: "The process applies post L-3, not post L-1.",
    shownAt: ["A4a"],
    inDemo: "Confirmed: Countries are notified after L-3. No change needed.",
  },
  {
    id: "Q4",
    title: "Regional Gx BD projects",
    question: "Regional Gx BD projects (Region accountable; slide footnote also says 'Gx & AI'). Handle as an archetype exception, or one of the four archetypes?",
    status: "Answered",
    answer: "Generics and AI follow the same process; AI is not a separate category. Exception: for regional Generics and AI BD projects, the Region is the owner rather than Global.",
    shownAt: [],
    inDemo: "Generics and AI is one platform. When a project is Generics and AI, BD and marked regional on the create-forecast request, the Region holds the Forecast Owner role for the whole lifecycle instead of Global.",
  },
  {
    id: "Q5",
    title: "Handshake when Global and Region do not agree",
    question: "If Global and the Assumption Reviewer (Region) cannot align in the handshake: does Global decide (last say) or does it escalate? Not yet defined.",
    status: "Answered",
    answer: "Alignment is required. A common baseline must be maintained from both Global and Regional perspectives, with the aligned version stored in SANITY for leadership review.",
    shownAt: ["A11", "A12"],
    inDemo: "There is no last-say or escalation path. Both sides must confirm before a version is published; if they have not aligned, the handshake stays open and \"not yet aligned\" is recorded. The aligned version is marked as aligned and pushed to SANITY.",
  },
  {
    id: "Q6",
    title: "Handshake before L-3?",
    question: "Before L-3 there is no handshake in the skeleton (CoE updates, Owner decides, Region input case by case). Confirm it is After L-3 only.",
    status: "Answered",
    answer: "Region involvement as Assumption Reviewer begins after L-3. Before L-3, regional input is handled case by case.",
    shownAt: ["B6", "B7"],
    inDemo: "Confirmed: no handshake before L-3. No change needed.",
  },
  {
    id: "Q7",
    title: "Scenarios in SANITY",
    question: "Do the selected scenarios travel with the final version into SANITY, or only the version itself? (Slide had 'archive selected scenarios'; now removed.)",
    status: "Answered",
    answer: "SANITY should support multiple scenarios (Baseline/upside/downside) alongside the relevant forecast versions, rather than being restricted to a single scenario.",
    shownAt: ["I7a", "B8a", "A14"],
    inDemo: "Each published version carries its scenarios (the Owner's selection, or baseline / upside / downside). Pushing the version stores it in SANITY with its scenarios, and the version history and the Audience view show them.",
  },
  {
    id: "Q8",
    title: "Who submits to the Assumption Reviewer",
    question: "After Co-leads update assumptions in the shared file, can any Co-lead push them to the Assumption Reviewer, or only the Country Assumption Editor Lead?",
    status: "Answered",
    answer: "Agreed direction: a Country group works on one shared version and any member can push. This is planned for after M1.",
    shownAt: ["A8"],
    inDemo: "For M1 the demo lets the Country Assumption Editor Lead push from A8; flip it to see any Co-lead push, as the Country group model will allow.",
    setting: "q8",
  },
  {
    id: "Q9",
    title: "Who Global asks before L-3",
    question: "Before L-3, when Global asks for input: only Region (Region Assumption Input / Editor), or can Global also ask Countries via the Editor Lead / Co-lead roles? Flow shows Region only.",
    status: "Answered",
    answer: "Global communicates directly with Regions in markets where regional structures exist. For the US and Canada, where there is no intermediate regional structure, Countries communicate directly with Global.",
    shownAt: ["I8", "B4a"],
    inDemo: "The case-log request form targets a Region, or the United States / Canada directly. For those two markets the Country (not a Region) responds and closes the request.",
  },
];

/** Things we interpreted from the updated workbook and want the SMEs to confirm. */
export type FollowUp = { id: string; topic: string; question: string; assumed: string };

export const FOLLOW_UPS: FollowUp[] = [
  {
    id: "N1",
    topic: "Country steps after L-3",
    question: "The archetype sheets now list A4a Notify Countries, A7 Country SME inputs, A8 Country edits assumptions and A9 Region review, while the flowchart tab still shows Editor Lead shares forecast, Co-leads update and a separate push step. Are the old steps replaced?",
    assumed: "Countries are notified automatically (A4a). Region assesses the impact (A5) and decides whether Country input is needed (A6). The Country team records SME inputs (A7), edits its local copy and pushes to Region (A8, A9). There is no separate 'Editor Lead shares' step.",
  },
  {
    id: "N2",
    topic: "Automatic notification scope",
    question: "Notify Countries is now automatic. Which countries are notified: all markets in the product scope?",
    assumed: "Notify Countries reaches the markets listed in the create-forecast request.",
  },
  {
    id: "N3",
    topic: "Push to SANITY",
    question: "An earlier sheet showed 'Publish V1 in Athena' and 'Archive' as separate steps. The flowchart shows one step, 'pushed to SANITY', and says only final versions are pushed. Is the push triggered right after the version is marked final (Initial, Before L-3) and after Notify Region & Countries (After L-3)?",
    assumed: "The version becomes the Source of Truth when it is marked final and is pushed to SANITY with its scenarios. There is no separate archive step. After L-3 the push to SANITY completes after the notification (A14).",
  },
  {
    id: "N4",
    topic: "US and Canada after L-3",
    question: "For the US and Canada there is no regional structure. Who holds the Assumption Reviewer role after L-3: Global?",
    assumed: "Global holds the Assumption Reviewer role for markets without a regional structure (US and Canada). The demo's after-L-3 markets all have a Region.",
  },
  {
    id: "N5",
    topic: "GLP-1",
    question: "Is GLP-1 a CCO Platform of its own (the case-log sample suggests so), or part of Biosimilars or Generics and AI?",
    assumed: "GLP-1 is a CCO Platform of its own.",
  },
  {
    id: "N6",
    topic: "Deadlines",
    question: "How does the annual planning deadline set by the Forecast Owner interact with a deadline the Country team proposes?",
    assumed: "The Forecast Owner's agreed date always wins; the Country team's proposal is the starting point.",
  },
  {
    id: "N7",
    topic: "Regional Generics and AI BD projects",
    question: "For these projects, who plays the Global side of the handshake and who is the Assumption Reviewer?",
    assumed: "The Region holds the Forecast Owner role (it stays the Owner); the Assumption Reviewer role follows the normal rule after L-3.",
  },
];
