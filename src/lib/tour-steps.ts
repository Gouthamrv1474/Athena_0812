export type TourStep = {
  route: string;
  persona: string;
  title: string;
  kicker: string;
  talkingPoints: string[];
  /** Matches a data-tour-id attribute on the page so the panel can scroll to / highlight it. */
  highlightId?: string;
};

export const TOUR_STEPS: TourStep[] = [
  {
    route: "/persona",
    persona: "Overview",
    title: "Welcome to ATHENA Personas",
    kicker: "Step 1 of 9",
    talkingPoints: [
      "Seven roles, all viewing the same forecast from a different angle.",
      "Underneath them, access really only has 3 tiers: Forecast Owner, Country Accountable + SMEs, and read-only Audience.",
      "Click Next to walk through each role in story order.",
    ],
    highlightId: "operating-model",
  },
  {
    route: "/governance",
    persona: "Governance flow",
    title: "Governance flow (SME skeleton)",
    kicker: "Step 2 of 9",
    talkingPoints: [
      "The SME swimlane chart, live: Initial, Before L-3 and After L-3. Lanes are platform roles, not org levels.",
      "Start with the Guided walkthrough tab: one update played across Owner, CoE, Country and Region, switching persona at each step.",
      "Yellow Qn badges are open queries for the SMEs. The demo runs on a stated default; Q1, Q5 and Q8 can be flipped live.",
    ],
  },
  {
    route: "/persona/accountable",
    persona: "Forecast Owner",
    title: "Forecast Owner",
    kicker: "Step 3 of 9",
    talkingPoints: [
      "Nalina owns the forecast end to end — try a scenario toggle (Downside / Base / Upside) on one project.",
      "Hit Sign-off to see the binding commercial decision lock in.",
      "She's also the only one who can push an approved version to SANITY — note the escalation tracker below.",
    ],
    highlightId: "scenario-console",
  },
  {
    route: "/persona/fc-coe",
    persona: "Forecasting Center of Excellence",
    title: "Forecasting Center of Excellence",
    kicker: "Step 4 of 9",
    talkingPoints: [
      "Before Nalina ever sees numbers, Gaurav's team builds them.",
      "Flip between QA & Gaps, the Assumptions Catalogue, and the Input Ownership Map tabs.",
      "This is the technical engine room — methodology, analogues, and gap closure.",
    ],
    highlightId: "qa-workbench",
  },
  {
    route: "/persona/region",
    persona: "Regional Lead",
    title: "Regional Lead",
    kicker: "Step 5 of 9",
    talkingPoints: [
      "Once a forecast reaches a market, Region is the approval gate — walk the country submissions table.",
      "Best moment in the demo: Version History & Partial Acceptance. Accept a few assumptions, reject a couple, then Finalize v3.0 live.",
      "Only the accepted subset carries into the next version — the full draft stays in the audit trail.",
    ],
    highlightId: "version-history",
  },
  {
    route: "/persona/country",
    persona: "Country Lead",
    title: "Country Lead",
    kicker: "Step 6 of 9",
    talkingPoints: [
      "Claire is where local evidence enters the system — fill in a channel split or discount and Submit.",
      "It lands directly in Region's approval queue.",
      "Note the Country Accountable & Team Access card below — access is top-down, one accountable person per market.",
    ],
    highlightId: "submission-form",
  },
  {
    route: "/persona/stakeholders",
    persona: "Cross-Functional Stakeholders",
    title: "Cross-Functional Stakeholders",
    kicker: "Step 7 of 9",
    talkingPoints: [
      "Not everyone touches the forecast for pricing reasons — sometimes it's a BD deal or a launch delay.",
      "Submit a trigger and watch it land in the audit log on the right.",
      "These are the predefined automated trigger types below the form.",
    ],
    highlightId: "trigger-form",
  },
  {
    route: "/persona/governance",
    persona: "Governance Board",
    title: "Governance Board",
    kicker: "Step 8 of 9",
    talkingPoints: [
      "When something breaches a threshold, it escalates here — outside the normal workflow.",
      "Try Confirm Decision & Ratify or Remand for Re-work on the Aflibercept case.",
      "Escalation is independent of process approvals — governance isn't optional even if everyone upstream already signed off.",
    ],
    highlightId: "ruling-console",
  },
  {
    route: "/persona/audience",
    persona: "Audience (Read-Only)",
    title: "Audience (Read-Only)",
    kicker: "Step 9 of 9",
    talkingPoints: [
      "Finance never sees any of that back-and-forth — just the published number.",
      "Toggle the Country / Region / Cluster / Global rollup selector to show the same v3.0 number at different altitudes.",
      "One forecast, one version history, seven different views — and only two roles can ever change a number.",
    ],
    highlightId: "rollup-viewer",
  },
];
