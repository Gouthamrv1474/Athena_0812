// Open queries from "Roles, Rules & Queries" (section C of the SME workbook), kept apart from the
// flow so they can be sent back to the functional SMEs. Each carries the default the demo assumes.
// The three with a `setting` can be flipped live in the demo (see GovSettings in engine.ts).

export type QueryStatus = "Open" | "To confirm" | "Gap";

export type OpenQuery = {
  id: string;
  title: string;
  question: string;
  status: QueryStatus;
  raisedBy: string;
  /** Flow step(s) where the query shows up on the SME chart. */
  shownAt: string[];
  /** What the demo does until the SMEs answer. */
  demoDefault: string;
  /** Key in GovSettings if the demo can toggle it. */
  setting?: "q1" | "q5" | "q8";
};

export const OPEN_QUERIES: OpenQuery[] = [
  {
    id: "Q1",
    title: "Time window for Countries and Global",
    question: "Time window for Countries and Global to give new assumptions: fixed per archetype, or set by the Owner at the time of notifying?",
    status: "Open",
    raisedBy: "Raised on call",
    shownAt: ["A4"],
    demoDefault: "Owner sets the window (number of days) when notifying Countries at A4.",
    setting: "q1",
  },
  {
    id: "Q2",
    title: "Archetype names",
    question: "Sheets are named Bio, GLP-1, In-house Gx, Cross-regional BD (from the earlier notes). Confirm the four archetypes.",
    status: "To confirm",
    raisedBy: "SME workbook",
    shownAt: [],
    demoDefault: "The archetype picker offers those four names. No archetype-specific overrides are defined yet (the sheets are blank).",
  },
  {
    id: "Q3",
    title: "L-1 vs L-3",
    question: "Message said 'post L-1 when countries are notified…'. Read as L-3. Confirm.",
    status: "To confirm",
    raisedBy: "SME workbook",
    shownAt: ["A4"],
    demoDefault: "Treated as L-3: Countries are notified at A4 in the After L-3 phase.",
  },
  {
    id: "Q4",
    title: "Regional Gx BD projects",
    question: "Regional Gx BD projects (Region accountable; slide footnote also says 'Gx & AI'). Handle as an archetype exception, or one of the four archetypes?",
    status: "To confirm",
    raisedBy: "SME workbook",
    shownAt: [],
    demoDefault: "Not modelled. The Forecast Owner is always a Global (CCO) role in the demo.",
  },
  {
    id: "Q5",
    title: "Handshake deadlock",
    question: "If Global and the Assumption Owner & Reviewer (Region) cannot align in the handshake: does Global decide (last say, as discussed on the call) or does it escalate? Not yet defined.",
    status: "Gap",
    raisedBy: "SME workbook",
    shownAt: ["A10", "A11"],
    demoDefault: "Global has the last say: the Forecast Owner can record a decision with rationale. Toggle to 'escalate' to log an escalation instead.",
    setting: "q5",
  },
  {
    id: "Q6",
    title: "Handshake before L-3?",
    question: "Before L-3 there is no handshake in the skeleton (CoE updates, Owner decides, Region input case by case). Confirm it is After L-3 only.",
    status: "To confirm",
    raisedBy: "SME workbook",
    shownAt: ["B6", "B7"],
    demoDefault: "Handshake exists only After L-3 (A10 / A11).",
  },
  {
    id: "Q7",
    title: "Scenarios travel to SANITY?",
    question: "Do the selected scenarios travel with the final version into SANITY, or only the version itself? (Slide had 'archive selected scenarios'; now removed.)",
    status: "To confirm",
    raisedBy: "SME workbook",
    shownAt: ["I7", "B8", "A12"],
    demoDefault: "Only the version itself is pushed to SANITY.",
  },
  {
    id: "Q8",
    title: "Who can push to the Assumption Owner & Reviewer",
    question: "After Co-leads update assumptions in the shared file, can any Co-lead push them to the Assumption Owner & Reviewer, or only the Country Assumption Editor Lead?",
    status: "Open",
    raisedBy: "Raised by you",
    shownAt: ["A7"],
    demoDefault: "Only the Country Assumption Editor Lead can push (A7).",
    setting: "q8",
  },
  {
    id: "Q9",
    title: "Who Global can ask before L-3",
    question: "Before L-3, when Global asks for input: only Region (Region Assumption Input / Editor), or can Global also ask Countries via the Editor Lead / Co-lead roles? Flow shows Region only.",
    status: "To confirm",
    raisedBy: "SME workbook",
    shownAt: ["I8", "B10"],
    demoDefault: "Region only. The Case Log records Region input requests.",
  },
];
