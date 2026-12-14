// Static demo data for the ATHENA persona dashboards.
// Figures and action items are illustrative only.

import {
  FlaskConical,
  Globe2,
  MapPin,
  Pencil,
  UserCheck,
  Users,
  type LucideIcon,
} from "lucide-react";

export type PersonaSlug =
  | "accountable"
  | "fc-coe"
  | "region"
  | "region-input"
  | "country"
  | "stakeholders";

export type Persona = {
  slug: PersonaSlug;
  name: string;
  roleTitle: string;
  shortLabel: string;
  representativeUser: {
    name: string;
    initials: string;
    title: string;
    department: string;
  };
  icon: LucideIcon;
  /** Set when the persona is not part of the SME governance flow: shown greyed out and not selectable. */
  disabledReason?: string;
  purpose: string;
  whoAreThey?: string;
  accountabilities: string[];
  keyInputs: string[];
  keyOutputs: string[];
  decisionRights: string[];
  mainInteractions: string[];
  lifecycleEmphasis: string;
  colorScheme: {
    badgeBg: string;
    badgeText: string;
    borderAccent: string;
  };
};

export const PERSONAS: Persona[] = [
  {
    slug: "accountable",
    name: "Forecast Owner",
    roleTitle: "Global Commercial & Portfolio Lead",
    shortLabel: "Forecast Owner",
    representativeUser: {
      name: "Nalina Sen",
      initials: "NS",
      title: "Global Commercial Head, Biosimilars & Cross-Regional BD",
      department: "Global Commercial Operations",
    },
    icon: UserCheck,
    purpose:
      "Acts as the single forecast owner (CCO Platform; Region for regional Gx and AI BD projects), driving strategic alignment, review, governance and final scenario sign-off. Owning the forecast does not mean performing every forecasting activity.",
    whoAreThey:
      "CCO Platform is the Forecast Owner, except where Region is accountable for regional Gx and AI BD projects.",
    accountabilities: [
      "Own overall business accountability for the forecast",
      "Define project scope and strategic/commercial direction",
      "Provide or coordinate required business inputs, options and scenario expectations",
      "Review forecast assumptions, outputs, sensitivities and business implications",
      "Challenge the consolidated outlook and request justified revisions",
      "Select three scenarios from the forecast ranges and provide final business sign-off",
      "Responsible for escalation, subject to agreed thresholds",
    ],
    keyInputs: ["Project definition and strategic intent", "Commercial priorities"],
    keyOutputs: [
      "Approved business direction and scenario selection",
      "Final sign-off / decision",
      "Documented rationale for requested business changes",
    ],
    decisionRights: [
      "Final business sign-off",
      "Acceptance of strategic and commercial implications",
      "Decision on whether the forecast remains fit for purpose, together with FC CoE technical assessment",
    ],
    mainInteractions: ["FC CoE", "Regions and Countries", "BD, PM, LM and other functions", "Applicable governance bodies"],
    lifecycleEmphasis:
      "Initial and before L-3: central ownership and strategic review. After L-3: consolidated project outlook, significant forecast changes, key markets, portfolio impact, supply implications and major value drivers.",
    colorScheme: {
      badgeBg: "bg-navy-50 text-navy-700 border-navy-200",
      badgeText: "text-navy-700",
      borderAccent: "border-l-navy-600",
    },
  },
  {
    slug: "fc-coe",
    name: "CoE / Co-owners",
    roleTitle: "Global Lead Forecaster & Methodology Architect",
    shortLabel: "CoE / Co-owners",
    representativeUser: {
      name: "Dr. Gaurav Verma",
      initials: "GV",
      title: "Head of FC CoE",
      department: "Global Commercial Analytics & Insights",
    },
    icon: FlaskConical,
    purpose:
      "Owns the technical quality of the forecast — not merely the consolidation of inputs — and converts available evidence into methodologically consistent assumptions, forecast ranges and scenarios. Acts as a strategic forecasting partner.",
    accountabilities: [
      "Be responsible for forecast quality, beyond consolidating stakeholder inputs",
      "Own and develop assumptions, including market share and competitive assessment",
      "Proactively close information gaps before requesting SME support",
      "Determine when and where SME input is required",
      "Lead the definition and evaluation of scenarios",
      "Select and apply forecasting methodologies and analogues",
      "Generate and update forecasts at the agreed granularity",
      "Perform technical quality assurance and global consolidation",
      "Maintain traceability of assumptions, evidence, rationale, timestamps, sources and approvals",
    ],
    keyInputs: [
      "Business direction and inputs from the forecast owner",
      "Regional and country market inputs when applicable",
      "System-triggered events and update requests",
    ],
    keyOutputs: [
      "Baseline and updated forecasts",
      "Documented assumptions and methodology",
      "Technical assessment and challenge",
      "Consolidated global forecast",
      "Audit-ready change and decision record",
    ],
    decisionRights: [
      "Technical validity and robustness of methods and assumptions",
      "How inputs are translated into consistent forecasting parameters",
      "Whether a technical forecast update is required",
    ],
    mainInteractions: [
      "Forecast Owner",
      "Regions and Countries",
      "Subject matter experts and approved data providers",
      "Integrated upstream and downstream systems",
    ],
    lifecycleEmphasis:
      "Remains responsible for forecast generation, assumption development, technical quality, documentation and global consolidation throughout the lifecycle.",
    colorScheme: {
      badgeBg: "bg-sky-50 text-sky-800 border-sky-200",
      badgeText: "text-sky-800",
      borderAccent: "border-l-sky-600",
    },
  },
  {
    slug: "region",
    name: "Assumption Reviewer (Region)",
    roleTitle: "Regional Commercial Director & Country Coordinator",
    shortLabel: "Assumption Reviewer",
    representativeUser: {
      name: "Marcus Lindner",
      initials: "ML",
      title: "Commercial Director, Western & Central Europe",
      department: "Regional Commercial Operations - Europe",
    },
    icon: Globe2,
    purpose:
      "Provides a regional market lens, coordinates country input and becomes the primary review and approval layer for local changes after L-3.",
    accountabilities: [
      "Define country scope in their respective region",
      "Assess market relevance of assumptions and outputs after L-3",
      "Coordinate and challenge country inputs",
      "Approve, reject or modify country-level assumptions and proposed forecast changes",
      "Confirm pack configurations with country input before regulatory submission",
      "Submit the approved regional view for global consolidation",
    ],
    keyInputs: [
      "Centrally generated forecast and assumptions",
      "Country proposals and documented rationale",
      "Regional market context and launch commitments",
    ],
    keyOutputs: [
      "Approved regional assumptions and forecast changes",
      "Regional approval / rejection decision",
      "Confirmed pack configuration and launch commitment",
    ],
    decisionRights: ["Regional approval of forecasts after L-3", "Modification or rejection of country-proposed assumptions"],
    mainInteractions: ["Countries", "FC CoE", "Forecast Owner", "Launch and other relevant functions"],
    lifecycleEmphasis: "Before L-3 the Assumption Reviewer role is held by Global. After L-3 it passes to Region: systematic review and primary approval layer before global consolidation.",
    colorScheme: {
      badgeBg: "bg-teal-50 text-teal-800 border-teal-200",
      badgeText: "text-teal-800",
      borderAccent: "border-l-teal-700",
    },
  },
  {
    slug: "region-input",
    name: "Region Input / Editor",
    roleTitle: "Regional Commercial Lead (input when Global asks)",
    shortLabel: "Region Input",
    representativeUser: {
      name: "Marcus Lindner",
      initials: "ML",
      title: "Commercial Director, Western & Central Europe",
      department: "Regional Commercial Operations - Europe",
    },
    icon: Pencil,
    purpose:
      "Gives targeted regional input and edits assumptions before L-3, only when Global asks, based on criteria still being defined. Has no approval rights.",
    accountabilities: [
      "Provide targeted regional input and edits when Global asks (criteria based)",
      "Be consulted on the Forecast Owner's review and scenario selection if needed",
    ],
    keyInputs: ["Request from Global, with the assumptions needed", "Regional market context"],
    keyOutputs: ["Regional input and edits on the requested assumptions"],
    decisionRights: ["None: input only, no approval rights"],
    mainInteractions: ["FC CoE", "Forecast Owner", "Assumption Reviewer (Global)"],
    lifecycleEmphasis: "Initial forecast and before L-3 only, and only when Global asks. After L-3 Region acts as Assumption Reviewer instead.",
    colorScheme: {
      badgeBg: "bg-cyan-50 text-cyan-800 border-cyan-200",
      badgeText: "text-cyan-800",
      borderAccent: "border-l-cyan-600",
    },
  },
  {
    slug: "country",
    name: "Country Team",
    roleTitle: "Country Brand Manager & Local Market Specialist",
    shortLabel: "Country Team",
    representativeUser: {
      name: "Claire Dupont",
      initials: "CD",
      title: "Product Lead, Specialty & Hospital Care Germany",
      department: "Country Commercial Operations - Germany",
    },
    icon: MapPin,
    purpose:
      "Contributes local market intelligence and proposes justified market-specific adjustments to the centrally generated forecast after L-3. The central forecast remains the starting point; country changes should be based on specific market insight.",
    accountabilities: [
      "Review centrally generated forecast outputs and underlying assumptions",
      "Provide market inputs, pricing assumptions, competitive intelligence and launch readiness information",
      "Provide and maintain channel-specific inputs such as retail, hospital and tender",
      "Propose forecast or assumption changes with documented rationale",
      "Support pack configuration definition and review",
    ],
    keyInputs: [
      "Centrally generated forecast",
      "Local market, channel, price, access and competitor evidence",
      "Approved product and pack structure",
    ],
    keyOutputs: [
      "Documented local assumptions and proposed changes",
      "Country forecast input for regional review",
      "Market validation and supporting evidence",
    ],
    decisionRights: ["Propose changes to forecasts / assumptions", "Maintain designated local inputs"],
    mainInteractions: ["Region", "FC CoE", "Forecast Owner"],
    lifecycleEmphasis: "Direct operational and systematic participation begins at L-3.",
    colorScheme: {
      badgeBg: "bg-amber-50 text-amber-800 border-amber-200",
      badgeText: "text-amber-800",
      borderAccent: "border-l-amber-600",
    },
  },
  {
    slug: "stakeholders",
    name: "Requestors",
    roleTitle: "CCO Platform, Region, BD&L and Launch / Project Management",
    shortLabel: "Requestor",
    representativeUser: {
      name: "Thomas Richter",
      initials: "TR",
      title: "Senior Launch & Portfolio Program Manager",
      department: "Global Launch & Program Management",
    },
    icon: Users,
    purpose: "Raise the initial FC request and the yearly update request, and provide specialist information or trigger a forecast review when a valid business event, decision or information change occurs.",
    whoAreThey: "CCO Platform, Region, Business Development & Licensing, and Launch / Project Management.",
    accountabilities: [
      "Initiate authorized forecast update requests",
      "Define affected product, market and assumptions",
      "Provide supporting evidence and specialist inputs",
      "Respond to clarification requests",
      "Receive notification of approved outcomes when relevant",
    ],
    keyInputs: [
      "Development milestones",
      "Launch timing",
      "Regulatory, market access and supply information",
      "Business development, project management or launch management decisions",
    ],
    keyOutputs: ["Complete update request", "Documented evidence and source", "Clarifications and specialist recommendations"],
    decisionRights: ["Request a review; approval rights depend on the governance design", "Trigger escalation where applicable"],
    mainInteractions: ["Forecast Owner", "FC CoE", "Regions / Countries where relevant"],
    lifecycleEmphasis: "Can participate throughout the lifecycle, based on trigger type, authorization and subject-matter need.",
    colorScheme: {
      badgeBg: "bg-orange-50 text-orange-800 border-orange-200",
      badgeText: "text-orange-800",
      borderAccent: "border-l-orange-600",
    },
  },
];

export function getPersona(slug: string) {
  return PERSONAS.find((p) => p.slug === slug);
}

// ---------- Responsibilities by lifecycle stage: the Forecast R&R RACI slides ----------

export type Stage = "initial" | "beforeL3" | "afterL3";

export const STAGE_LABELS: Record<Stage, string> = {
  initial: "Initial forecast",
  beforeL3: "Before L-3",
  afterL3: "After L-3",
};

/** One pill: who, and their RACI letter with the slide's qualifier, e.g. "A/R (if asked)". */
export type LifecycleEntry = { slug: PersonaSlug; raci: string };
export type LifecycleRow = { activity: string; initial?: LifecycleEntry[]; beforeL3?: LifecycleEntry[]; afterL3?: LifecycleEntry[] };

const e = (slug: PersonaSlug, raci: string): LifecycleEntry => ({ slug, raci });
const REGION_INPUT = [e("accountable", "I"), e("fc-coe", "C"), e("region", "R (review)"), e("region-input", "A/R (if asked)")];
const REQUEST = [e("stakeholders", "A/R"), e("accountable", "I"), e("fc-coe", "I")];
const PUSH_V1 = [e("stakeholders", "I"), e("accountable", "I"), e("fc-coe", "A/R")];

// Source: Forecast R&R RACI slides (Initial forecast, Before L-3, After L-3). A blank stage means the activity does not occur then.
export const LIFECYCLE_ROWS: LifecycleRow[] = [
  { activity: "Raise FC / update request", initial: REQUEST, beforeL3: REQUEST, afterL3: REQUEST },
  { activity: "Assign roles", initial: [e("accountable", "A/R"), e("fc-coe", "I")] },
  { activity: "Assess gaps and generate forecast", initial: [e("accountable", "C"), e("fc-coe", "A/R")] },
  {
    activity: "Decide if update is needed",
    beforeL3: [e("accountable", "A/R"), e("fc-coe", "C")],
    afterL3: [e("accountable", "A/R"), e("fc-coe", "C"), e("region", "C")],
  },
  { activity: "Update forecast and technical QA", beforeL3: [e("accountable", "I"), e("fc-coe", "A/R")] },
  { activity: "Central baseline and notify Regions", afterL3: [e("accountable", "I"), e("fc-coe", "A/R"), e("region", "I"), e("country", "I")] },
  { activity: "Region assumption input (criteria based)", initial: REGION_INPUT, beforeL3: REGION_INPUT },
  { activity: "Share forecast and request input from Countries", afterL3: [e("accountable", "I"), e("region", "A/R")] },
  {
    activity: "Update and push Country assumptions",
    afterL3: [e("accountable", "I"), e("fc-coe", "I"), e("region", "C (challenge)"), e("country", "A/R (push)")],
  },
  {
    activity: "Assumption review / Approval",
    afterL3: [e("accountable", "C (challenge)"), e("fc-coe", "I"), e("region", "A/R"), e("country", "I")],
  },
  {
    activity: "Technical QA and Global–Region handshake",
    afterL3: [e("accountable", "C (challenge)"), e("fc-coe", "A/R (QA)"), e("region", "R (handshake)")],
  },
  {
    activity: "Owner review and scenario selection",
    initial: [e("accountable", "A/R"), e("fc-coe", "C")],
    beforeL3: [e("accountable", "A/R"), e("fc-coe", "C"), e("region-input", "C (if needed)")],
  },
  { activity: "Approve / Mark Final", initial: [e("accountable", "A/R"), e("fc-coe", "I")], beforeL3: [e("accountable", "A/R"), e("fc-coe", "I")] },
  { activity: "Consolidation / Mark Final", afterL3: [e("accountable", "A/R"), e("fc-coe", "I"), e("region", "I"), e("country", "I")] },
  {
    activity: "Push V1 to SANITY (automatic)",
    initial: PUSH_V1,
    beforeL3: PUSH_V1,
    afterL3: [...PUSH_V1, e("region", "I"), e("country", "I")],
  },
];

export const LIFECYCLE_NOTES =
  "Assumption Reviewer role is held by Global before L-3 and passes to Region at L-3 (Global can still challenge) · Region input only when Global asks, based on criteria being defined (no approval rights) · Countries are not involved before L-3 · Every forecast is updated or confirmed at least once a year";

// ---------- Dummy per-persona dashboard content ----------

export type PersonaKpi = { label: string; value: string; note: string };

export const PERSONA_KPIS: Record<PersonaSlug, PersonaKpi[]> = {
  accountable: [
    { label: "Awaiting your sign-off", value: "2", note: "Due by 14 November 2026 (Ustekinumab, Edaravone)" },
    { label: "Scenarios selected this cycle", value: "4/6", note: "Base, Upside (+15%), Downside (-20%)" },
    { label: "Active escalations", value: "1", note: "SDZ-Aflibercept portfolio net impact" },
    { label: "Avg. review turnaround", value: "3.2 days", note: "Target SLA < 5 days" },
  ],
  "fc-coe": [
    { label: "In technical QA", value: "3", note: "Pre-consolidation checks active" },
    { label: "Assumption sets calibrated", value: "11", note: "Across 6 live products this cycle" },
    { label: "SME engagements open", value: "2", note: "Market share, competitive analogue" },
    { label: "Avg. model cycle time", value: "1.8 days", note: "Baseline to first calibrated output" },
  ],
  region: [
    { label: "Country submissions pending", value: "4", note: "DE, FR, UK, IT submissions in review" },
    { label: "Pack configs confirmed", value: "5/6", note: "Pre-regulatory review gate complete" },
    { label: "Affiliates coordinated", value: "9", note: "Across 3 European cluster teams" },
    { label: "Regional variance to plan", value: "+3.4%", note: "Consolidated vs target budget" },
  ],
  "region-input": [
    { label: "Input requests from Global", value: "1", note: "Criteria based; none open without a Global ask" },
    { label: "Assumptions edited this cycle", value: "3", note: "Market share and uptake, before L-3" },
    { label: "Awaiting Owner review", value: "1", note: "Consulted if the Owner needs regional input" },
    { label: "Approval rights", value: "0", note: "Input only; approval sits with the Assumption Reviewer" },
  ],
  country: [
    { label: "Proposed adjustments", value: "6", note: "Documented with local market evidence" },
    { label: "Awaiting regional sign-off", value: "3", note: "Pricing and tender adjustments" },
    { label: "Channel assumptions updated", value: "9", note: "Retail, Hospital, Tender channels" },
    { label: "Validation dossiers", value: "12", note: "Attached competitor and tender data" },
  ],
  stakeholders: [
    { label: "Update triggers logged", value: "5", note: "BD (2), Project Mgmt (2), Launch (1)" },
    { label: "Awaiting CoE technical intake", value: "2", note: "Clarifications requested on launch delay" },
    { label: "Outcome notifications", value: "8", note: "Approved milestone adjustments" },
    { label: "Avg. trigger turnaround", value: "4.1 days", note: "Submission to model execution" },
  ],
};

export type PersonaAction = {
  forecastId: string;
  stage: Stage;
  task: string;
  due?: string;
  priority: "High" | "Medium" | "Urgent";
  actionType: "Sign-off" | "QA Review" | "Regional Approval" | "Market Input" | "Trigger Intake" | "Governance Ruling";
};

export const PERSONA_ACTIONS: Record<PersonaSlug, PersonaAction[]> = {
  accountable: [
    { forecastId: "sdz-ustekinumab", stage: "afterL3", task: "Select 3 scenarios and provide final commercial sign-off", due: "14 November 2026", priority: "Urgent", actionType: "Sign-off" },
    { forecastId: "sdz-edaravone", stage: "beforeL3", task: "Assess strategic fit & commercial scope for before-L-3 update", due: "18 November 2026", priority: "High", actionType: "Sign-off" },
    { forecastId: "sdz-aflibercept", stage: "afterL3", task: "Confirm portfolio revenue impact ahead of executive governance review", due: "21 November 2026", priority: "Medium", actionType: "Sign-off" },
  ],
  "fc-coe": [
    { forecastId: "sdz-daptomycin", stage: "initial", task: "Calibrate analogue curve, address epidemiology gaps & select methodology", due: "12 November 2026", priority: "High", actionType: "QA Review" },
    { forecastId: "sdz-liraglutide", stage: "afterL3", task: "Regenerate forecast with updated country pricing & regional uptake inputs", due: "15 November 2026", priority: "Urgent", actionType: "QA Review" },
    { forecastId: "sdz-ustekinumab", stage: "afterL3", task: "Execute technical QA audit on penetration elasticity before global consolidation", due: "16 November 2026", priority: "High", actionType: "QA Review" },
  ],
  region: [
    { forecastId: "sdz-ustekinumab", stage: "afterL3", task: "Review and approve country-proposed price discounts (Germany, France)", due: "13 November 2026", priority: "Urgent", actionType: "Regional Approval" },
    { forecastId: "sdz-denosumab", stage: "afterL3", task: "Coordinate cluster country scope and confirm pack configuration submission", due: "17 November 2026", priority: "High", actionType: "Regional Approval" },
  ],
  "region-input": [
    { forecastId: "sdz-edaravone", stage: "beforeL3", task: "Edit regional market share assumptions when Global asks", due: "22 November 2026", priority: "Medium", actionType: "Market Input" },
  ],
  country: [
    { forecastId: "sdz-ustekinumab", stage: "afterL3", task: "Submit local hospital tender discount adjustment with hospital data dossier", due: "11 November 2026", priority: "Urgent", actionType: "Market Input" },
    { forecastId: "sdz-aflibercept", stage: "afterL3", task: "Provide channel-specific tender inputs & retail margin shift for Germany", due: "15 November 2026", priority: "High", actionType: "Market Input" },
    { forecastId: "sdz-daptomycin", stage: "afterL3", task: "Validate pack selling unit configuration and hospital channel launch timeline", due: "19 November 2026", priority: "Medium", actionType: "Market Input" },
  ],
  stakeholders: [
    { forecastId: "sdz-liraglutide", stage: "afterL3", task: "Initiate formal update request: regulatory launch milestone delayed by 2 months (LM)", due: "12 November 2026", priority: "Urgent", actionType: "Trigger Intake" },
    { forecastId: "sdz-edaravone", stage: "beforeL3", task: "Upload amended in-licensing royalty and co-promotion terms (BD)", due: "16 November 2026", priority: "High", actionType: "Trigger Intake" },
    { forecastId: "sdz-ustekinumab", stage: "afterL3", task: "Submit clinical trial milestone update response to FC CoE clarification query (PM)", due: "20 November 2026", priority: "Medium", actionType: "Trigger Intake" },
  ],
};
