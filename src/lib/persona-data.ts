// Static demo data. Derived from "ATHENA – Roles & Responsibilities guide" (section 3 & 4).
// Figures and action items are illustrative only.

import {
  FlaskConical,
  Gavel,
  Globe2,
  MapPin,
  UserCheck,
  Users,
  type LucideIcon,
} from "lucide-react";

export type PersonaSlug =
  | "accountable"
  | "fc-coe"
  | "region"
  | "country"
  | "stakeholders"
  | "governance";

export type Persona = {
  slug: PersonaSlug;
  name: string;
  shortLabel: string;
  icon: LucideIcon;
  purpose: string;
  whoAreThey?: string;
  accountabilities: string[];
  keyInputs: string[];
  keyOutputs: string[];
  decisionRights: string[];
  mainInteractions: string[];
  lifecycleEmphasis: string;
};

export const PERSONAS: Persona[] = [
  {
    slug: "accountable",
    name: "Party Accountable for the Forecast",
    shortLabel: "Accountable",
    icon: UserCheck,
    purpose:
      "Acts as the single party accountable for the forecast and drives strategic alignment, review, governance and final scenario sign-off. Accountability does not mean performing every forecasting activity.",
    whoAreThey:
      "CCO Platform is accountable for all Bio, GLP-1, Gx-In-house and Gx Cross regional BD projects. Regions are accountable for single-region Gx BD projects.",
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
      "Initial and before L-3: central ownership and strategic review. From L-3: consolidated project outlook, significant forecast changes, key markets, portfolio impact, supply implications and major value drivers.",
  },
  {
    slug: "fc-coe",
    name: "Forecasting Center of Excellence (FC CoE)",
    shortLabel: "FC CoE",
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
      "Business direction and inputs from the party accountable for the forecast",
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
      "Party accountable for the forecast",
      "Regions and Countries",
      "Subject matter experts and approved data providers",
      "Integrated upstream and downstream systems",
    ],
    lifecycleEmphasis:
      "Remains responsible for forecast generation, assumption development, technical quality, documentation and global consolidation throughout the lifecycle.",
  },
  {
    slug: "region",
    name: "Region",
    shortLabel: "Region",
    icon: Globe2,
    purpose:
      "Provides a regional market lens, coordinates country input and becomes the primary review and approval layer for local changes from L-3.",
    accountabilities: [
      "Provide targeted expertise before L-3 when specifically required",
      "Define country scope in their respective region",
      "Assess market relevance of assumptions and outputs from L-3",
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
    decisionRights: ["Regional approval of forecasts from L-3", "Modification or rejection of country-proposed assumptions"],
    mainInteractions: ["Countries", "FC CoE", "Party accountable for the forecast", "Launch and other relevant functions"],
    lifecycleEmphasis: "Before L-3: consulted selectively. From L-3: systematic review and primary approval layer before global consolidation.",
  },
  {
    slug: "country",
    name: "Country",
    shortLabel: "Country",
    icon: MapPin,
    purpose:
      "Contributes local market intelligence and proposes justified market-specific adjustments to the centrally generated forecast from L-3. The central forecast remains the starting point; country changes should be based on specific market insight.",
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
    mainInteractions: ["Region", "FC CoE", "Party accountable for the forecast"],
    lifecycleEmphasis: "Direct operational and systematic participation begins at L-3.",
  },
  {
    slug: "stakeholders",
    name: "Authorized Stakeholders and Functions",
    shortLabel: "Stakeholders",
    icon: Users,
    purpose: "Provide specialist information or initiate a forecast review when a valid business event, decision or information change occurs.",
    whoAreThey: "Business Development, Project Management and Launch Management.",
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
    mainInteractions: ["Party accountable for the forecast", "FC CoE", "Regions / Countries where relevant"],
    lifecycleEmphasis: "Can participate throughout the lifecycle, based on trigger type, authorization and subject-matter need.",
  },
  {
    slug: "governance",
    name: "Applicable Governance Body",
    shortLabel: "Governance",
    icon: Gavel,
    purpose: "Reviews and decides escalated material matters under the approved governance framework.",
    accountabilities: [
      "Review escalated forecast changes against the approved governance framework",
      "Make or confirm decisions that exceed approval thresholds",
    ],
    keyInputs: ["Change rationale, impact and supporting evidence", "Prior review and approval history"],
    keyOutputs: ["Governance decision and conditions", "Documented approval, rejection or direction"],
    decisionRights: ["Final authority for matters within its governance mandate"],
    mainInteractions: ["Party accountable for the forecast", "Relevant Regions, Countries and functions"],
    lifecycleEmphasis: "Engaged only when predefined (escalation) criteria, thresholds or trigger conditions are met.",
  },
];

export function getPersona(slug: string) {
  return PERSONAS.find((p) => p.slug === slug);
}

// ---------- Section 4: Responsibilities by lifecycle stage ----------

export type Stage = "initial" | "beforeL3" | "fromL3";

export const STAGE_LABELS: Record<Stage, string> = {
  initial: "Initial forecast",
  beforeL3: "Before L-3",
  fromL3: "From L-3",
};

export type LifecycleEntry = { slug: PersonaSlug | "system"; verb: string };

export type LifecycleRow = {
  activity: string;
  initial: LifecycleEntry[];
  beforeL3: LifecycleEntry[];
  fromL3: LifecycleEntry[];
};

export const LIFECYCLE_ROWS: LifecycleRow[] = [
  {
    activity: "Develop and challenge assumptions",
    initial: [{ slug: "fc-coe", verb: "Develop" }],
    beforeL3: [
      { slug: "fc-coe", verb: "Develop" },
      { slug: "accountable", verb: "Challenge (on need basis)" },
      { slug: "region", verb: "Challenge (on need basis)" },
    ],
    fromL3: [
      { slug: "fc-coe", verb: "Develop" },
      { slug: "region", verb: "Challenge" },
      { slug: "country", verb: "Challenge" },
    ],
  },
  {
    activity: "Initiate forecast",
    initial: [{ slug: "accountable", verb: "Initiate" }],
    beforeL3: [
      { slug: "accountable", verb: "Initiate" },
      { slug: "region", verb: "Initiate (authorized)" },
      { slug: "stakeholders", verb: "Initiate (authorized)" },
    ],
    fromL3: [
      { slug: "accountable", verb: "Initiate" },
      { slug: "region", verb: "Initiate (authorized)" },
      { slug: "stakeholders", verb: "Initiate (authorized)" },
    ],
  },
  {
    activity: "Provide business inputs",
    initial: [{ slug: "accountable", verb: "Provide inputs" }],
    beforeL3: [
      { slug: "accountable", verb: "Provide inputs" },
      { slug: "region", verb: "Targeted input (on need basis)" },
    ],
    fromL3: [
      { slug: "country", verb: "Provide inputs" },
      { slug: "region", verb: "Provide inputs" },
      { slug: "accountable", verb: "Provide inputs" },
    ],
  },
  {
    activity: "Generate forecast",
    initial: [{ slug: "fc-coe", verb: "Generate" }],
    beforeL3: [{ slug: "fc-coe", verb: "Generate" }],
    fromL3: [{ slug: "fc-coe", verb: "Generate" }],
  },
  {
    activity: "Review assumptions",
    initial: [{ slug: "accountable", verb: "Review" }],
    beforeL3: [
      { slug: "accountable", verb: "Review (on need basis)" },
      { slug: "region", verb: "Review (on need basis)" },
    ],
    fromL3: [
      { slug: "country", verb: "Review" },
      { slug: "region", verb: "Review" },
    ],
  },
  {
    activity: "Perform technical quality assurance",
    initial: [{ slug: "fc-coe", verb: "QA" }],
    beforeL3: [{ slug: "fc-coe", verb: "QA" }],
    fromL3: [{ slug: "fc-coe", verb: "QA" }],
  },
  {
    activity: "Approve local forecast",
    initial: [],
    beforeL3: [],
    fromL3: [
      { slug: "country", verb: "Submit" },
      { slug: "region", verb: "Approve" },
    ],
  },
  {
    activity: "Review consolidated outlook",
    initial: [{ slug: "accountable", verb: "Review" }],
    beforeL3: [
      { slug: "accountable", verb: "Review (global)" },
      { slug: "region", verb: "Review (regional, on need basis)" },
    ],
    fromL3: [
      { slug: "accountable", verb: "Review (global)" },
      { slug: "region", verb: "Review (regional, where applicable)" },
    ],
  },
  {
    activity: "Escalate material matters",
    initial: [{ slug: "governance", verb: "Escalate & decide" }],
    beforeL3: [{ slug: "governance", verb: "Escalate & decide" }],
    fromL3: [{ slug: "governance", verb: "Escalate & decide" }],
  },
  {
    activity: "Record workflow and rationale",
    initial: [{ slug: "system", verb: "Record (ATHENA)" }],
    beforeL3: [{ slug: "system", verb: "Record (ATHENA)" }],
    fromL3: [{ slug: "system", verb: "Record (ATHENA)" }],
  },
];

// ---------- Dummy per-persona dashboard content ----------

export type PersonaKpi = { label: string; value: string; note: string };

export const PERSONA_KPIS: Record<PersonaSlug, PersonaKpi[]> = {
  accountable: [
    { label: "Awaiting your sign-off", value: "2", note: "Due by Nov 14" },
    { label: "Scenarios selected this cycle", value: "4/6", note: "Base, upside, downside" },
    { label: "Escalations raised", value: "1", note: "SDZ-Aflibercept portfolio impact" },
    { label: "Avg. review turnaround", value: "3.2 days", note: "Across active forecasts" },
  ],
  "fc-coe": [
    { label: "In technical QA", value: "3", note: "Pre-consolidation" },
    { label: "Assumption sets updated", value: "11", note: "This cycle" },
    { label: "SME engagements open", value: "2", note: "Market share, competitive" },
    { label: "Avg. generation cycle time", value: "1.8 days", note: "Baseline to first output" },
  ],
  region: [
    { label: "Country submissions pending", value: "4", note: "Awaiting regional decision" },
    { label: "Pack configs confirmed", value: "5/6", note: "Before regulatory submission" },
    { label: "Countries coordinated", value: "9", note: "Across 3 clusters" },
    { label: "Escalations initiated", value: "0", note: "This cycle" },
  ],
  country: [
    { label: "Proposed changes submitted", value: "6", note: "With documented rationale" },
    { label: "Awaiting regional decision", value: "3", note: "Approve / reject / modify" },
    { label: "Channel inputs updated", value: "9", note: "Retail, hospital, tender" },
    { label: "Market validation docs", value: "12", note: "Attached as evidence" },
  ],
  stakeholders: [
    { label: "Update requests initiated", value: "5", note: "BD, PM, LM" },
    { label: "Awaiting clarification", value: "2", note: "From FC CoE" },
    { label: "Outcome notifications", value: "8", note: "Received this cycle" },
    { label: "Avg. request-to-decision", value: "4.1 days", note: "Across all triggers" },
  ],
  governance: [
    { label: "Escalations this cycle", value: "1", note: "Material forecast change" },
    { label: "Decisions pending", value: "1", note: "Portfolio impact threshold" },
    { label: "Avg. decision time", value: "5 days", note: "From escalation to ruling" },
    { label: "Thresholds breached", value: "2", note: "Net sales, supply implications" },
  ],
};

export type PersonaAction = {
  forecastId: string;
  stage: Stage;
  task: string;
  due?: string;
};

export const PERSONA_ACTIONS: Record<PersonaSlug, PersonaAction[]> = {
  accountable: [
    { forecastId: "sdz-ustekinumab", stage: "fromL3", task: "Select three scenarios and provide final business sign-off", due: "Nov 14" },
    { forecastId: "sdz-edaravone", stage: "beforeL3", task: "Assess strategic fit for the before-L-3 update" },
    { forecastId: "sdz-aflibercept", stage: "fromL3", task: "Confirm portfolio impact ahead of consolidated outlook review" },
  ],
  "fc-coe": [
    { forecastId: "sdz-daptomycin", stage: "initial", task: "Assess data gaps, develop assumptions and select methodology" },
    { forecastId: "sdz-liraglutide", stage: "fromL3", task: "Regenerate forecast after country and regional inputs" },
    { forecastId: "sdz-ustekinumab", stage: "fromL3", task: "Perform technical QA ahead of global consolidation" },
  ],
  region: [
    { forecastId: "sdz-ustekinumab", stage: "fromL3", task: "Approve country-proposed assumption changes (Germany, France)" },
    { forecastId: "sdz-denosumab", stage: "fromL3", task: "Coordinate country scope and confirm pack configuration" },
    { forecastId: "sdz-edaravone", stage: "beforeL3", task: "Challenge country forecast inputs on a need basis" },
  ],
  country: [
    { forecastId: "sdz-ustekinumab", stage: "fromL3", task: "Propose pricing change with documented rationale (Germany)" },
    { forecastId: "sdz-aflibercept", stage: "fromL3", task: "Provide channel-specific tender inputs (Nordics)" },
    { forecastId: "sdz-daptomycin", stage: "fromL3", task: "Support pack configuration review (Cluster 1)" },
  ],
  stakeholders: [
    { forecastId: "sdz-liraglutide", stage: "fromL3", task: "Initiate update: launch timing shifted by two months (LM)" },
    { forecastId: "sdz-edaravone", stage: "beforeL3", task: "Provide specialist input on in-licensing terms (BD)" },
    { forecastId: "sdz-ustekinumab", stage: "fromL3", task: "Respond to FC CoE clarification request (PM)" },
  ],
  governance: [
    { forecastId: "sdz-aflibercept", stage: "fromL3", task: "Confirm decision on portfolio-impact change exceeding threshold" },
    { forecastId: "sdz-ustekinumab", stage: "fromL3", task: "Review escalated scenario-selection rationale" },
  ],
};
