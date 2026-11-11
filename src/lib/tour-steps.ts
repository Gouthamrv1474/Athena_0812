export type TourStep = {
  route: string;
  persona: string;
  title: string;
  /** Shown above the title. Filled in as "<tour> - Step i of n" when omitted. */
  kicker?: string;
  talkingPoints: string[];
  /** Matches a data-tour-id attribute on the page so the panel can scroll to / highlight it. */
  highlightId?: string;
};

const PERSONA_STEPS: TourStep[] = [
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

export type TourId = "personas" | "forecast" | "review" | "scenarios" | "end-to-end";

export type Tour = {
  id: TourId;
  title: string;
  /** One line for the demo hub. */
  summary: string;
  audience: string;
  /** Where "Open freely" lands (no walkthrough). */
  href: string;
  steps: TourStep[];
};

const U = "/forecast/sdz-ustekinumab";

const FORECAST_TOUR_STEPS: TourStep[] = [
  {
    route: `${U}/scope`,
    persona: "Forecast Owner",
    title: "Scope Configuration",
    talkingPoints: [
      "A forecast starts with its scope: product, molecule, therapy area, indication and workstream.",
      "Product category and program stage (Initial, Before L-3, After L-3) decide which flow and rules apply later.",
      "Setup is four steps on the left; the action bar autosaves and moves to the next step.",
    ],
  },
  {
    route: `${U}/launch-lifecycle`,
    persona: "Forecast Owner",
    title: "Launch & Lifecycle Configuration",
    talkingPoints: [
      "Lifecycle stage, launch timelines, competition metrics and probability of success.",
      "Penetration is measured from the launch date, so this step feeds every later calculation.",
    ],
  },
  {
    route: `${U}/sku-pack`,
    persona: "Forecast Owner",
    title: "Volume and SKU Details",
    talkingPoints: [
      "Primary pack specifications and hospital distribution units for volume modelling.",
      "SKU splits and new SKUs open in dialogs so the page stays a single working view.",
    ],
  },
  {
    route: `${U}/market-channel`,
    persona: "Forecast Owner",
    title: "Market & Channel Segmentation",
    talkingPoints: [
      "Distribution channels and the country scope that the forecast aggregates over.",
      "Create Forecast ends setup and opens the five-step workspace.",
    ],
  },
  {
    route: `${U}/market-estimation`,
    persona: "FC CoE and Country",
    title: "Market Estimation",
    talkingPoints: [
      "The workspace starts with the market: the epidemiology funnel by country and year.",
      "This is where country experts propose assumption changes later in the cycle.",
    ],
  },
  {
    route: `${U}/market-events`,
    persona: "FC CoE and Country",
    title: "Market Events",
    talkingPoints: [
      "Each event has a year and a volume impact; events adjust the baseline market.",
      "Adding or removing an event is a structural change, which Review tracks separately.",
    ],
  },
  {
    route: `${U}/market-segmentation`,
    persona: "FC CoE and Country",
    title: "Market Segmentation",
    talkingPoints: ["Channel split of the event-adjusted market. Shares total 100%."],
  },
  {
    route: `${U}/launch-details`,
    persona: "FC CoE and Country",
    title: "Launch Details",
    talkingPoints: ["Launch date and the penetration curve, measured in years since launch."],
  },
  {
    route: `${U}/demand-revenue`,
    persona: "FC CoE and Country",
    title: "Demand & Revenue Estimation",
    talkingPoints: [
      "Demand and revenue are built from the earlier steps, with gross-to-net inputs on the revenue side.",
      "Save & View Outputs opens the results.",
    ],
  },
  {
    route: `${U}/outputs`,
    persona: "Forecast Owner",
    title: "Outputs",
    talkingPoints: [
      "Net sales, share and volume for the base case, plus scenarios, simulator and key insights.",
      "Review & submit hands the working version to Review; the Scenario tab links to the detailed comparison.",
    ],
  },
];

const REVIEW_TOUR_STEPS: TourStep[] = [
  {
    route: "/review",
    persona: "Reviewer",
    title: "Review queue",
    talkingPoints: [
      "Review shows how an existing forecast changed during the current update: the team's working history.",
      "Pick a forecast to open its review. The persona menu has a Reviewer view for the country specialist.",
    ],
  },
  {
    route: "/review?forecast=sdz-ustekinumab",
    persona: "Reviewer",
    title: "What changed in this update",
    talkingPoints: [
      "Scope and structural changes first (markets, setup, methodology, events, channels), each with who, when and why.",
      "Then changed parameters in Forecast step order, with every edit listed under its table. The latest edit is the working value; earlier edits are kept.",
      "Overlapping edits are split per market and period so nothing is hidden.",
    ],
  },
  {
    route: "/review?forecast=sdz-ustekinumab",
    persona: "Forecast Owner",
    title: "Submit and approve",
    talkingPoints: [
      "Any team member submits the working version once aligned. Only the Forecast Owner approves or rejects; a rejection needs a reason.",
      "Approval creates the next approved version (1.x becomes 2). The Activity log tab records inputs, structural changes, notes and decisions.",
    ],
  },
];

const SCENARIO_TOUR_STEPS: TourStep[] = [
  {
    route: "/scenario-comparison",
    persona: "Forecast Owner",
    title: "Scenario comparison",
    talkingPoints: [
      "Compare the current case against base by KPI, country and year.",
      "Switch KPI, country, slice and yearly or monthly grain; the chart and table follow.",
    ],
  },
  {
    route: `${U}/outputs?tab=scenarios`,
    persona: "Forecast Owner",
    title: "From Outputs",
    talkingPoints: [
      "The same comparison is reachable from Forecast > Outputs > Scenario Comparison.",
      "It compares approved versions; it is separate from the Review audit trail.",
    ],
  },
];

const END_TO_END_STEPS: TourStep[] = [
  {
    route: `${U}/scope`,
    persona: "Forecast Owner",
    title: "1. Create the forecast",
    talkingPoints: [
      "The Global owner creates the forecast: scope, launch and lifecycle, SKUs, markets and channels.",
      "The same product, SDZ-Ustekinumab, carries through the whole story.",
    ],
  },
  {
    route: `${U}/market-estimation`,
    persona: "FC CoE and Country",
    title: "2. Build the inputs",
    talkingPoints: [
      "The workspace holds the assumptions: market, events, segmentation, launch and demand and revenue.",
      "Once published, the forecast goes to the countries for their input.",
    ],
  },
  {
    route: "/governance/walkthrough",
    persona: "All roles",
    title: "3. The update, role by role",
    talkingPoints: [
      "The governance walkthrough plays one update across Owner, FC CoE, Country and Region, switching role at each step.",
      "Roles are platform roles, not org levels; the demo runs on stated defaults for open queries.",
    ],
  },
  {
    route: "/review?forecast=sdz-ustekinumab",
    persona: "Reviewer",
    title: "4. Country inputs come back to Global",
    talkingPoints: [
      "Country edits return to Global as a queue to review: every change with who, when, previous and new value, and why.",
      "The Forecast Owner accepts or rejects; approval creates the next approved version.",
    ],
  },
  {
    route: "/scenario-comparison",
    persona: "Forecast Owner",
    title: "5. Compare scenarios",
    talkingPoints: ["With the version approved, compare cases by KPI, country and year before the decision."],
  },
  {
    route: "/persona",
    persona: "Overview",
    title: "6. Who sees what",
    talkingPoints: [
      "Seven roles view the same forecast from different angles; only a few can change a number.",
      "Start the Personas tour from here for a role-by-role view.",
    ],
  },
];

export const TOURS: Record<TourId, Tour> = {
  personas: {
    id: "personas",
    title: "Personas",
    summary: "Seven roles viewing the same forecast from different angles, and who can change what.",
    audience: "Anyone new to the operating model",
    href: "/persona",
    steps: PERSONA_STEPS,
  },
  forecast: {
    id: "forecast",
    title: "Forecast creation",
    summary: "The nine-step flow from scope to demand and revenue, then outputs.",
    audience: "Forecast owners and the FC CoE",
    href: `${U}/scope`,
    steps: FORECAST_TOUR_STEPS,
  },
  review: {
    id: "review",
    title: "Review",
    summary: "What changed in an update, who changed it and why, and the owner's approval.",
    audience: "Forecast owners, regions and countries",
    href: "/review",
    steps: REVIEW_TOUR_STEPS,
  },
  scenarios: {
    id: "scenarios",
    title: "Scenario comparison",
    summary: "Compare cases against base by KPI, country and year.",
    audience: "Forecast owners and leadership",
    href: "/scenario-comparison",
    steps: SCENARIO_TOUR_STEPS,
  },
  "end-to-end": {
    id: "end-to-end",
    title: "End to end",
    summary: "One forecast cycle: create, update by country, review and approve, compare.",
    audience: "Stakeholder demos",
    href: `${U}/scope`,
    steps: END_TO_END_STEPS,
  },
};

export const TOUR_LIST: Tour[] = [TOURS["end-to-end"], TOURS.forecast, TOURS.review, TOURS.scenarios, TOURS.personas];

/** Which module tour the header pill offers for a path (null = none). Governance has its own in-page walkthrough. */
export function tourForPath(pathname: string): TourId | null {
  if (pathname.startsWith("/persona")) return "personas";
  if (pathname.startsWith("/forecast")) return "forecast";
  if (pathname.startsWith("/review")) return "review";
  if (pathname.startsWith("/scenario-comparison")) return "scenarios";
  return null;
}
