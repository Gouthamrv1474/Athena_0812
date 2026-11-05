// Static demo data for the ATHENA persona dashboards.
// Figures and action items are illustrative only.

import {
  Eye,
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
  | "governance"
  | "audience";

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
      "Acts as the single forecast owner, driving strategic alignment, review, governance and final scenario sign-off. Owning the forecast does not mean performing every forecasting activity.",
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
    colorScheme: {
      badgeBg: "bg-navy-50 text-navy-700 border-navy-200",
      badgeText: "text-navy-700",
      borderAccent: "border-l-navy-600",
    },
  },
  {
    slug: "fc-coe",
    name: "Forecasting Center of Excellence",
    roleTitle: "Global Lead Forecaster & Methodology Architect",
    shortLabel: "Forecasting CoE",
    representativeUser: {
      name: "Dr. Gaurav Verma",
      initials: "GV",
      title: "Head of Forecasting Center of Excellence (FC CoE)",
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
    name: "Regional Lead",
    roleTitle: "Regional Commercial Director & Country Coordinator",
    shortLabel: "Regional Lead",
    representativeUser: {
      name: "Marcus Lindner",
      initials: "ML",
      title: "Commercial Director, Western & Central Europe",
      department: "Regional Commercial Operations - Europe",
    },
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
    mainInteractions: ["Countries", "FC CoE", "Forecast Owner", "Launch and other relevant functions"],
    lifecycleEmphasis: "Before L-3: consulted selectively. From L-3: systematic review and primary approval layer before global consolidation.",
    colorScheme: {
      badgeBg: "bg-teal-50 text-teal-800 border-teal-200",
      badgeText: "text-teal-800",
      borderAccent: "border-l-teal-700",
    },
  },
  {
    slug: "country",
    name: "Country Lead",
    roleTitle: "Country Brand Manager & Local Market Specialist",
    shortLabel: "Country Lead",
    representativeUser: {
      name: "Claire Dupont",
      initials: "CD",
      title: "Product Lead, Specialty & Hospital Care Germany",
      department: "Country Commercial Operations - Germany",
    },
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
    name: "Cross-Functional Stakeholders",
    roleTitle: "Business Development, Project & Launch Management Specialist",
    shortLabel: "Cross-Functional Partner",
    representativeUser: {
      name: "Thomas Richter",
      initials: "TR",
      title: "Senior Launch & Portfolio Program Manager",
      department: "Global Launch & Program Management",
    },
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
    mainInteractions: ["Forecast Owner", "FC CoE", "Regions / Countries where relevant"],
    lifecycleEmphasis: "Can participate throughout the lifecycle, based on trigger type, authorization and subject-matter need.",
    colorScheme: {
      badgeBg: "bg-orange-50 text-orange-800 border-orange-200",
      badgeText: "text-orange-800",
      borderAccent: "border-l-orange-600",
    },
  },
  {
    slug: "governance",
    name: "Governance Board",
    roleTitle: "Portfolio Review Board & Escalation Committee",
    shortLabel: "Governance Board",
    representativeUser: {
      name: "Dr. Elena Rostova",
      initials: "ER",
      title: "Chair, Executive Portfolio Governance & Risk Committee",
      department: "Executive Leadership Team & Sandoz Portfolio Board",
    },
    icon: Gavel,
    disabledReason: "Not in the SME governance flow (thresholds and escalation removed; alignment between Global and Region is required instead). Kept for the demo, disabled until the flow defines a board step.",
    purpose: "Reviews and decides escalated material matters under the approved governance framework.",
    accountabilities: [
      "Review escalated forecast changes against the approved governance framework",
      "Make or confirm decisions that exceed approval thresholds",
    ],
    keyInputs: ["Change rationale, impact and supporting evidence", "Prior review and approval history"],
    keyOutputs: ["Governance decision and conditions", "Documented approval, rejection or direction"],
    decisionRights: ["Final authority for matters within its governance mandate"],
    mainInteractions: ["Forecast Owner", "Relevant Regions, Countries and functions"],
    lifecycleEmphasis: "Engaged only when predefined (escalation) criteria, thresholds or trigger conditions are met.",
    colorScheme: {
      badgeBg: "bg-stone-100 text-stone-800 border-stone-300",
      badgeText: "text-stone-800",
      borderAccent: "border-l-stone-600",
    },
  },
  {
    slug: "audience",
    name: "Audience (Read-Only)",
    roleTitle: "Finance & Portfolio Reporting Viewer",
    shortLabel: "Audience",
    representativeUser: {
      name: "Priya Nair",
      initials: "PN",
      title: "Finance Lead, Portfolio Reporting",
      department: "Global Finance & Business Planning",
    },
    icon: Eye,
    purpose:
      "Views published forecast outputs for reporting and planning. Not part of the live workflow — always sees the current source-of-truth version, with no edit, comment, or approval rights.",
    whoAreThey:
      "Finance leaders, portfolio reporting teams, and other non-forecasting stakeholders who need visibility without workflow access. Access is provisioned top-down by the Forecast Owner; audience roles cannot self-request access to a forecast they aren't aware of.",
    accountabilities: [
      "View the latest published (source-of-truth) forecast outputs only — never an in-progress draft",
      "Consume consolidated output views rolled up by Country, Region, Cluster, or Global",
      "Hold no edit, comment, suggestion, or approval rights on live forecast versions",
      "Receive access only when the Forecast Owner grants it — cannot self-request",
    ],
    keyInputs: ["Published major forecast version", "Country-to-region-to-cluster mapping/consolidation rules"],
    keyOutputs: ["Read-only reporting views", "Exported snapshots for business reviews"],
    decisionRights: ["None — view only"],
    mainInteractions: ["Forecast Owner (grants access)", "Forecasting CoE (source of published outputs)"],
    lifecycleEmphasis:
      "Present throughout the lifecycle wherever a published version exists; always reflects the current source of truth, never a pending draft under review.",
    colorScheme: {
      badgeBg: "bg-slate-50 text-slate-700 border-slate-200",
      badgeText: "text-slate-700",
      borderAccent: "border-l-slate-500",
    },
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
  governance: [
    { label: "Escalated matters open", value: "1", note: "Material forecast variance >$50M threshold" },
    { label: "Decisions pending board", value: "1", note: "SDZ-Aflibercept competitive response" },
    { label: "Avg. ruling cycle", value: "5.0 days", note: "From formal escalation to binding sign-off" },
    { label: "Risk thresholds tracked", value: "4", note: "Gross margin, launch slip, supply bottleneck" },
  ],
  audience: [
    { label: "Published forecasts visible", value: "6", note: "Current source-of-truth versions only" },
    { label: "Last sync from SANITY", value: "2 hrs ago", note: "Auto-refreshed on every major publish" },
    { label: "Default rollup level", value: "Region", note: "Switchable to Country, Cluster or Global" },
    { label: "Edit / approval rights", value: "0", note: "Read-only access, provisioned by Forecast Owner" },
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
    { forecastId: "sdz-ustekinumab", stage: "fromL3", task: "Select 3 scenarios and provide final commercial sign-off", due: "14 November 2026", priority: "Urgent", actionType: "Sign-off" },
    { forecastId: "sdz-edaravone", stage: "beforeL3", task: "Assess strategic fit & commercial scope for before-L-3 update", due: "18 November 2026", priority: "High", actionType: "Sign-off" },
    { forecastId: "sdz-aflibercept", stage: "fromL3", task: "Confirm portfolio revenue impact ahead of executive governance review", due: "21 November 2026", priority: "Medium", actionType: "Sign-off" },
  ],
  "fc-coe": [
    { forecastId: "sdz-daptomycin", stage: "initial", task: "Calibrate analogue curve, address epidemiology gaps & select methodology", due: "12 November 2026", priority: "High", actionType: "QA Review" },
    { forecastId: "sdz-liraglutide", stage: "fromL3", task: "Regenerate forecast with updated country pricing & regional uptake inputs", due: "15 November 2026", priority: "Urgent", actionType: "QA Review" },
    { forecastId: "sdz-ustekinumab", stage: "fromL3", task: "Execute technical QA audit on penetration elasticity before global consolidation", due: "16 November 2026", priority: "High", actionType: "QA Review" },
  ],
  region: [
    { forecastId: "sdz-ustekinumab", stage: "fromL3", task: "Review and approve country-proposed price discounts (Germany, France)", due: "13 November 2026", priority: "Urgent", actionType: "Regional Approval" },
    { forecastId: "sdz-denosumab", stage: "fromL3", task: "Coordinate cluster country scope and confirm pack configuration submission", due: "17 November 2026", priority: "High", actionType: "Regional Approval" },
    { forecastId: "sdz-edaravone", stage: "beforeL3", task: "Challenge regional market share assumptions on need basis", due: "22 November 2026", priority: "Medium", actionType: "Regional Approval" },
  ],
  country: [
    { forecastId: "sdz-ustekinumab", stage: "fromL3", task: "Submit local hospital tender discount adjustment with hospital data dossier", due: "11 November 2026", priority: "Urgent", actionType: "Market Input" },
    { forecastId: "sdz-aflibercept", stage: "fromL3", task: "Provide channel-specific tender inputs & retail margin shift for Germany", due: "15 November 2026", priority: "High", actionType: "Market Input" },
    { forecastId: "sdz-daptomycin", stage: "fromL3", task: "Validate pack SKU configuration and hospital channel launch timeline", due: "19 November 2026", priority: "Medium", actionType: "Market Input" },
  ],
  stakeholders: [
    { forecastId: "sdz-liraglutide", stage: "fromL3", task: "Initiate formal update request: regulatory launch milestone delayed by 2 months (LM)", due: "12 November 2026", priority: "Urgent", actionType: "Trigger Intake" },
    { forecastId: "sdz-edaravone", stage: "beforeL3", task: "Upload amended in-licensing royalty and co-promotion terms (BD)", due: "16 November 2026", priority: "High", actionType: "Trigger Intake" },
    { forecastId: "sdz-ustekinumab", stage: "fromL3", task: "Submit clinical trial milestone update response to FC CoE clarification query (PM)", due: "20 November 2026", priority: "Medium", actionType: "Trigger Intake" },
  ],
  governance: [
    { forecastId: "sdz-aflibercept", stage: "fromL3", task: "Review escalated portfolio-impact change exceeding $50M net variance threshold", due: "10 November 2026", priority: "Urgent", actionType: "Governance Ruling" },
    { forecastId: "sdz-ustekinumab", stage: "fromL3", task: "Deliberate on contested scenario-selection between Commercial and Supply Chain", due: "17 November 2026", priority: "High", actionType: "Governance Ruling" },
  ],
  // Read-only role: no write queue by design.
  audience: [],
};
