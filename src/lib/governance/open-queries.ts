// Queries from "Roles, Rules & Queries" (section C of the SME workbook, WS2 Unified Framework V-4-11). The SMEs have
// answered all but Q8. Each entry keeps the question, the SME answer in their words, and how the demo applies it.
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
    shownAt: ["A5", "A6"],
    inDemo: "Countries are notified automatically with a default window. The Country team proposes the response date at A6 (Country SME inputs); the Forecast Owner can agree or change it from the Global–Country interaction card. Reminders and escalation follow the agreed date.",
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
    shownAt: ["A5"],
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
    question: "If Global and the Assumption Owner & Reviewer (Region) cannot align in the handshake: does Global decide (last say) or does it escalate? Not yet defined.",
    status: "Answered",
    answer: "Alignment is required. A common baseline must be maintained from both Global and Regional perspectives, with the aligned version stored in SANITY for leadership review.",
    shownAt: ["A10", "A11"],
    inDemo: "There is no last-say or escalation path. Both sides must confirm before a version is published; if they have not aligned, the handshake stays open and \"not yet aligned\" is recorded. The aligned version is marked as aligned and archived in SANITY.",
  },
  {
    id: "Q6",
    title: "Handshake before L-3?",
    question: "Before L-3 there is no handshake in the skeleton (CoE updates, Owner decides, Region input case by case). Confirm it is After L-3 only.",
    status: "Answered",
    answer: "Region involvement as Assumption Owner & Reviewer begins after L-3. Before L-3, regional input is handled case by case.",
    shownAt: ["B6", "B7"],
    inDemo: "Confirmed: no handshake before L-3. No change needed.",
  },
  {
    id: "Q7",
    title: "Scenarios in SANITY",
    question: "Do the selected scenarios travel with the final version into SANITY, or only the version itself? (Slide had 'archive selected scenarios'; now removed.)",
    status: "Answered",
    answer: "SANITY should support multiple scenarios (Baseline/upside/downside) alongside the relevant forecast versions, rather than being restricted to a single scenario.",
    shownAt: ["I8", "B9", "A14"],
    inDemo: "Each published version carries its scenarios (the Owner's selection, or baseline / upside / downside). The Archive step stores the version and its scenarios in SANITY, and the version history and the Audience view show them.",
  },
  {
    id: "Q8",
    title: "Who submits to the Assumption Owner & Reviewer",
    question: "After Co-leads update assumptions in the shared file, can any Co-lead push them to the Assumption Owner & Reviewer, or only the Country Assumption Editor Lead?",
    status: "Open",
    shownAt: ["A7"],
    inDemo: "Still unanswered. The demo assumes only the Country Assumption Editor Lead can submit from A7; flip it to see Co-leads submit.",
    setting: "q8",
  },
  {
    id: "Q9",
    title: "Who Global asks before L-3",
    question: "Before L-3, when Global asks for input: only Region (Region Assumption Input / Editor), or can Global also ask Countries via the Editor Lead / Co-lead roles? Flow shows Region only.",
    status: "Answered",
    answer: "Global communicates directly with Regions in markets where regional structures exist. For the US and Canada, where there is no intermediate regional structure, Countries communicate directly with Global.",
    shownAt: ["I9", "B10"],
    inDemo: "The case-log request form targets a Region, or the United States / Canada directly. For those two markets the Country (not a Region) responds and closes the request.",
  },
];

/** Things we interpreted from the updated workbook and want the SMEs to confirm. */
export type FollowUp = { id: string; topic: string; question: string; assumed: string };

export const FOLLOW_UPS: FollowUp[] = [
  {
    id: "N1",
    topic: "Country steps after L-3",
    question: "The archetype sheets now list A5 Notify Countries, A6 Country SME inputs, A7 Country edits assumptions and A8 Region review, while the flowchart tab still shows Editor Lead shares forecast, Co-leads update and a separate push step. Are the old steps replaced?",
    assumed: "Yes. Countries are notified automatically (A5); the Country team records SME inputs (A6) and edits its local copy (A7), then submits to Region (A8). There is no separate 'Editor Lead shares' or 'push' step.",
  },
  {
    id: "N2",
    topic: "Automatic notification scope",
    question: "Notify Countries is now automatic. Which countries are notified: all markets in the product scope?",
    assumed: "The markets listed in the create-forecast request.",
  },
  {
    id: "N3",
    topic: "Publish and Archive",
    question: "The sheets show 'Publish V1 in Athena' and 'Archive' as separate steps, while the flowchart still says 'pushed to SANITY'. Is the archive triggered right after publishing (Initial, Before L-3) and after Notify Region & Countries (After L-3)?",
    assumed: "Yes: the version is published in Athena and becomes the Source of Truth; the archive then stores the version and its scenarios in SANITY. After L-3 the archive follows the notification (A14).",
  },
  {
    id: "N4",
    topic: "US and Canada after L-3",
    question: "For the US and Canada there is no regional structure. Who holds the Assumption Owner & Reviewer role after L-3: Global?",
    assumed: "Not modelled yet; the demo's after-L-3 markets all have a Region.",
  },
  {
    id: "N5",
    topic: "GLP-1",
    question: "Is GLP-1 a CCO Platform of its own (the case-log sample suggests so), or part of Biosimilars or Generics and AI?",
    assumed: "A CCO Platform of its own.",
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
    question: "For these projects, who plays the Global side of the handshake and who is the Assumption Owner & Reviewer?",
    assumed: "The Region holds the Forecast Owner role (it stays the Owner); the Assumption Owner & Reviewer role follows the normal rule after L-3.",
  },
];
