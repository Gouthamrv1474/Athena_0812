"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { Notice } from "@/components/ui/notice";
import { KpiPortfolio } from "@/components/dashboard/kpi-portfolio";
import { useLandingPersona } from "@/components/dashboard/landing-persona";
import {
  LANDING_INBOX,
  canPerform,
  landingAction,
  type AssumptionDraft,
  type InboxItem,
  type LandingActionId,
} from "@/lib/landing-config";
import { ForecastKpiCards } from "./forecast-kpi-cards";
import { PersonaNavigation } from "./persona-navigation";
import { PersonaPageHeader } from "./persona-page-header";
import { WaitingOnMeInbox } from "./waiting-on-me-inbox";
import { coOwnerInboxItem, consumeCoOwnerDecision, consumeFreshOwnerSubmission, ownerInboxItem, readDecisions, readFlowMarks, readOwnerSubmission, recordFlowMark, recordOwnerDecision, type FlowMark, type TrackedSubmission } from "@/lib/owner-submission";

function actionNotice(action: LandingActionId, name?: string) {
  const forecast = name ?? "This forecast";
  const messages: Partial<Record<LandingActionId, { title: string; body: string }>> = {
    export: {
      title: "Forecast list ready",
      body: "The list for this cycle includes every forecast currently on this page.",
    },
    "accept-assign": {
      title: "Request assigned",
      body: `${forecast} is assigned to the Forecast Co-owner. The status is now Assigned.`,
    },
    "generate-forecast": {
      title: "Forecast generation started",
      body: `${forecast} is now generating. The result will show in Waiting on me when the run finishes.`,
    },
    "submit-for-approval": {
      title: "Submitted for approval",
      body: `${forecast} is in review with the Forecast Owner. You can open the forecast while they decide.`,
    },
    "review-submission": {
      title: "Submission ready for review",
      body: `${forecast} is waiting on the Forecast Owner. Open the decision to approve it or send it back.`,
    },
    "review-assumptions": {
      title: "Assumptions in review",
      body: `${forecast} is with the country reviewer. Their comments come back before the Forecast Owner decides.`,
    },
    "validate-assumptions": {
      title: "Assumptions validated",
      body: `${forecast} passed country validation. It can now go to the Forecast Owner for approval.`,
    },
    "challenge-assumptions": {
      title: "Assumptions challenged",
      body: `${forecast} has a challenge from the country reviewer. The forecaster needs to respond before it moves on.`,
    },
    "provide-feedback": {
      title: "Feedback sent",
      body: `Your comments on ${forecast} are with the forecaster.`,
    },
    "submit-validation": {
      title: "Validation submitted",
      body: `${forecast} is validated and sent to the Forecast Owner.`,
    },
    "request-changes": {
      title: "Changes requested",
      body: `${forecast} is back with the forecasting team. They can revise it and submit again.`,
    },
    approve: {
      title: "Forecast approved",
      body: `${forecast} is approved. The co-owner will see it as Approved in Waiting on me.`,
    },
    reject: {
      title: "Forecast rejected",
      body: `${forecast} is rejected. The co-owner will see it as Rejected and can revise the submission.`,
    },
    "edit-forecast": {
      title: "Forecast ready to edit",
      body: `${forecast} is open for edits. Save it and submit again when the changes are done.`,
    },
    "continue-forecast": {
      title: "Forecast resumed",
      body: `${forecast} is back in progress. Continue from the last saved step.`,
    },
    "open-forecast": {
      title: "Forecast opened",
      body: `${forecast} is open. Review the latest inputs and outputs there.`,
    },
  };
  return messages[action] ?? {
    title: landingAction(action).label,
    body: `${forecast} is updated. You can follow it from Waiting on me.`,
  };
}

const ASSUMPTION_ACTIONS = new Set<LandingActionId>([
  "review-assumptions",
  "validate-assumptions",
  "challenge-assumptions",
  "provide-feedback",
  "submit-validation",
  "request-changes",
]);

const OWNER_DECISION = new Set<LandingActionId>(["review-submission", "approve", "reject", "request-changes"]);

type Panel =
  | { kind: "assumptions"; item: InboxItem }
  | { kind: "decision"; item: InboxItem }
  | null;

export function ForecastLandingPage() {
  const router = useRouter();
  const { personaId, config } = useLandingPersona();
  const [tab, setTab] = React.useState(config.tabs[0].id);
  const [panel, setPanel] = React.useState<Panel>(null);
  const [drafts, setDrafts] = React.useState<AssumptionDraft[]>([]);
  const [notice, setNotice] = React.useState<{ tone: "info" | "success" | "error"; title: string; body: string } | null>(null);
  const [marks, setMarks] = React.useState<Record<string, FlowMark>>({});
  const [submitted, setSubmitted] = React.useState<TrackedSubmission | null>(null);
  const [decisions, setDecisions] = React.useState<TrackedSubmission[]>([]);

  React.useEffect(() => {
    setTab(config.tabs[0].id);
    setPanel(null);
    const fresh = consumeFreshOwnerSubmission();
    const decidedProduct = consumeCoOwnerDecision();
    const pending = readOwnerSubmission();
    const saved = readDecisions();
    setSubmitted(pending);
    setDecisions(saved);
    setMarks(readFlowMarks());
    if (personaId === "owner" && fresh) {
      setNotice({
        tone: "success",
        title: "Forecast submitted",
        body: `${fresh.name} is in Waiting on me. Open Review Submission to accept it or send it back.`,
      });
      return;
    }
    const decided = saved.find((item) => item.product === decidedProduct);
    if (personaId === "co-owner" && decided?.decision) {
      setNotice({
        tone: decided.decision === "approved" ? "success" : "info",
        title: decided.decision === "approved" ? "Forecast approved" : "Forecast rejected",
        body: decided.decision === "approved"
          ? `${decided.name} is approved and sits at the top of Waiting on me.`
          : `${decided.name} is rejected and sits at the top of Waiting on me. Revise it and submit again.`,
      });
      return;
    }
    setNotice(null);
  }, [config, personaId]);

  const activeTab = config.tabs.find((item) => item.id === tab) ?? config.tabs[0];
  const markFor = (item: InboxItem) => marks[item.id] ?? marks[item.product];
  const withMark = (item: InboxItem): InboxItem => {
    const mark = markFor(item);
    if (mark === "assigned" && item.action === "accept-assign") {
      return { ...item, status: "assigned", type: "Assigned", detail: "Assigned to the Forecast Co-owner" };
    }
    if (mark === "submitted" && (item.action === "submit-for-approval" || item.action === "edit-forecast")) {
      return { ...item, status: "in-review", type: "Submission", detail: item.action === "edit-forecast" ? "Resubmitted for Forecast Owner approval" : "Submitted for Forecast Owner approval", action: "open-forecast" };
    }
    return item;
  };
  const decidedProducts = new Set(decisions.map((item) => item.product));
  const pendingRow = submitted && !submitted.decision && !decidedProducts.has(submitted.product) ? ownerInboxItem(submitted) : null;
  const submittedToOwner = LANDING_INBOX["co-owner"]
    .filter((item) => markFor(item) === "submitted" && !decidedProducts.has(item.product))
    .map((item) => ({
      ...item,
      id: `owner-review-${item.id}`,
      from: "Dr. Gaurav Verma",
      type: "Submission",
      detail: "Submitted for approval",
      status: "in-review" as const,
      action: "review-submission" as const,
      views: ["portfolio"],
    }));
  const source = personaId === "owner"
    ? [
        ...(pendingRow ? [pendingRow] : []),
        ...submittedToOwner,
        ...decisions.map(ownerInboxItem),
        ...LANDING_INBOX.owner.filter((item) => item.id !== pendingRow?.id && !decidedProducts.has(item.product) && !decisions.some((decision) => decision.id === item.id)),
      ]
    : personaId === "co-owner"
      ? [
          ...decisions.flatMap((item) => {
            const row = coOwnerInboxItem(item);
            return row ? [row] : [];
          }),
          ...LANDING_INBOX["co-owner"].filter((item) => !decidedProducts.has(item.product)),
        ]
      : LANDING_INBOX[personaId];
  const visible = source.map(withMark).filter((item) => personaId === "owner" || item.views.includes(activeTab.id));

  const deny = (action: LandingActionId) => {
    setNotice({
      tone: "error",
      title: "This action is not available to you",
      body: `A ${config.roleLabel} cannot ${landingAction(action).label.toLowerCase()}. Someone in the role that owns this step needs to do it.`,
    });
  };

  const placeholder = (action: LandingActionId, item?: InboxItem) => {
    if (action === "create-forecast") {
      router.push("/forecast/new/scope");
      return;
    }
    if (action === "review-forecasts") {
      document.getElementById("forecasts")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (action === "export") {
      const note = actionNotice(action);
      setNotice({ tone: "info", title: note.title, body: note.body });
      return;
    }
    if (action === "generate-forecast" || action === "continue-forecast" || action === "edit-forecast" || action === "open-forecast") {
      const match = item?.href?.match(/^\/forecast\/([^/?]+)/);
      const forecastId = match?.[1] ?? item?.product?.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") ?? "new";
      const from = action === "edit-forecast" ? "edit" : action === "continue-forecast" ? "continue" : action === "open-forecast" ? "open" : "generate";
      const product = encodeURIComponent(item?.product ?? "New forecast");
      const role = personaId === "owner" ? "owner" : "co-owner";
      router.push(`/forecast/${forecastId}/scope?role=${role}&from=${from}&product=${product}`);
      return;
    }
    if (item && action === "accept-assign") recordFlowMark("assigned", item);
    if (item && action === "submit-for-approval") recordFlowMark("submitted", item);
    if (item && (action === "accept-assign" || action === "submit-for-approval")) setMarks(readFlowMarks());
    const note = actionNotice(action, item?.name);
    setNotice({ tone: "success", title: note.title, body: note.body });
  };

  const run = (action: LandingActionId, item?: InboxItem) => {
    if (!canPerform(personaId, action)) {
      deny(action);
      return;
    }
    if (!item && action === "review-assumptions" && personaId === "country") {
      const first = source.find((row) => row.views.includes(activeTab.id)) ?? source[0];
      if (first) {
        setDrafts(first.assumptions.map((row) => ({ ...row })));
        setPanel({ kind: "assumptions", item: first });
        setNotice(null);
        return;
      }
    }
    if (item && ASSUMPTION_ACTIONS.has(action) && personaId === "country") {
      setDrafts(item.assumptions.map((row) => ({ ...row })));
      setPanel({ kind: "assumptions", item });
      setNotice(null);
      return;
    }
    if (item && OWNER_DECISION.has(action) && personaId === "owner") {
      setPanel({ kind: "decision", item });
      setNotice(null);
      return;
    }
    if (item && action === "review-assumptions" && personaId === "co-owner" && item.href) {
      router.push(item.href);
      return;
    }
    placeholder(action, item);
  };

  const closePanel = () => setPanel(null);

  return (
    <div className="space-y-8">
      <PersonaPageHeader config={config} onAction={(action) => run(action)} />
      {notice ? (
        <div className="fixed top-20 right-4 z-40 w-[min(28rem,calc(100%-2rem))] sm:right-8">
          <Notice tone={notice.tone} title={notice.title} onDismiss={() => setNotice(null)}>
            {notice.body}
          </Notice>
        </div>
      ) : null}
      {personaId === "owner" ? null : (
        <PersonaNavigation tabs={config.tabs} value={activeTab.id} onChange={setTab} />
      )}
      <WaitingOnMeInbox config={config} items={visible} onAction={(item, action) => run(action, item)} />
      <ForecastKpiCards kpis={config.kpis} />
      <KpiPortfolio scope={personaId === "owner" ? undefined : activeTab.scope} showNavigation={personaId === "owner"} />
      {panel?.kind === "assumptions" ? (
        <AssumptionPanel
          item={panel.item}
          drafts={drafts}
          reviewer="Claire Dupont"
          onChange={setDrafts}
          onClose={closePanel}
          onRun={(action) => {
            if (!canPerform(personaId, action)) {
              deny(action);
              return;
            }
            const note = actionNotice(action, panel.item.name);
            setNotice({ tone: "success", title: note.title, body: note.body });
            closePanel();
          }}
        />
      ) : null}
      {panel?.kind === "decision" ? (
        <DecisionPanel
          item={panel.item}
          onClose={closePanel}
          onRun={(action) => {
            if (!canPerform(personaId, action)) {
              deny(action);
              return;
            }
            if (action === "open-forecast") {
              placeholder(action, panel.item);
              return;
            }
            if (action === "approve" || action === "reject") {
              recordOwnerDecision(action === "approve" ? "approved" : "rejected", panel.item);
              setSubmitted(readOwnerSubmission());
              setDecisions(readDecisions());
            }
            const note = actionNotice(action, panel.item.name);
            setNotice({ tone: "success", title: note.title, body: note.body });
            closePanel();
          }}
        />
      ) : null}
    </div>
  );
}

function AssumptionPanel({
  item,
  drafts,
  reviewer,
  onChange,
  onClose,
  onRun,
}: {
  item: InboxItem;
  drafts: AssumptionDraft[];
  reviewer: string;
  onChange: (next: AssumptionDraft[]) => void;
  onClose: () => void;
  onRun: (action: LandingActionId) => void;
}) {
  const update = (id: string, patch: Partial<AssumptionDraft>) => {
    onChange(drafts.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy-900/40 p-4 sm:items-center">
      <div role="dialog" aria-modal="true" aria-labelledby="assumption-title" className="max-h-[90vh] w-full max-w-3xl overflow-auto rounded-2xl border bg-card p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-gold-700">Country assumption review</p>
            <h2 id="assumption-title" className="mt-1 text-lg font-semibold text-navy-800">{item.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{item.market} · submitted by {item.from} on {item.submittedOn}. Reviewer: {reviewer}.</p>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-lg p-2 text-muted-foreground hover:bg-muted"><X className="size-4" /></button>
        </div>
        <div className="mt-4 space-y-3">
          {drafts.map((row) => (
            <div key={row.id} className="rounded-xl border border-navy-100 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-navy-800">{row.name}</p>
                <span className="text-xs font-medium text-navy-600">{row.status}</span>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-medium text-muted-foreground">Existing value
                  <input readOnly value={row.existing} className="mt-1 h-9 w-full rounded-lg border bg-muted px-2.5 text-sm text-navy-800" />
                </label>
                <label className="text-xs font-medium text-muted-foreground">Proposed value
                  <input value={row.proposed} onChange={(event) => update(row.id, { proposed: event.target.value })} className="mt-1 h-9 w-full rounded-lg border bg-card px-2.5 text-sm text-navy-800" />
                </label>
                <label className="text-xs font-medium text-muted-foreground sm:col-span-2">Country comment
                  <textarea value={row.comment} onChange={(event) => update(row.id, { comment: event.target.value })} className="mt-1 min-h-16 w-full rounded-lg border bg-card px-2.5 py-2 text-sm text-navy-800" />
                </label>
                <label className="text-xs font-medium text-muted-foreground sm:col-span-2">Challenge reason
                  <textarea value={row.challenge} onChange={(event) => update(row.id, { challenge: event.target.value, status: event.target.value ? "Challenged" : row.status })} className="mt-1 min-h-16 w-full rounded-lg border bg-card px-2.5 py-2 text-sm text-navy-800" />
                </label>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <PanelButton action="challenge-assumptions" onRun={onRun} />
          <PanelButton action="provide-feedback" onRun={onRun} />
          <PanelButton action="request-changes" onRun={onRun} />
          <PanelButton action="validate-assumptions" onRun={onRun} />
          <PanelButton action="submit-validation" onRun={onRun} />
        </div>
      </div>
    </div>
  );
}

function DecisionPanel({
  item,
  onClose,
  onRun,
}: {
  item: InboxItem;
  onClose: () => void;
  onRun: (action: LandingActionId) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy-900/40 p-4 sm:items-center">
      <div role="dialog" aria-modal="true" aria-labelledby="decision-title" className="w-full max-w-lg rounded-2xl border bg-card p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-gold-700">Forecast Owner decision</p>
            <h2 id="decision-title" className="mt-1 text-lg font-semibold text-navy-800">{item.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">Approve this submission, reject it, or send it back for changes.</p>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-lg p-2 text-muted-foreground hover:bg-muted"><X className="size-4" /></button>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div><dt className="text-xs text-muted-foreground">From</dt><dd className="font-medium text-navy-800">{item.from}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Due</dt><dd className="font-medium text-navy-800">{item.due}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Market</dt><dd className="font-medium text-navy-800">{item.market}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Type</dt><dd className="font-medium text-navy-800">{item.type}</dd></div>
        </dl>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <PanelButton action="request-changes" onRun={onRun} />
          <PanelButton action="reject" onRun={onRun} />
          <PanelButton action="approve" onRun={onRun} />
          {item.href ? <PanelButton action="open-forecast" onRun={onRun} /> : null}
        </div>
      </div>
    </div>
  );
}

function PanelButton({ action, onRun }: { action: LandingActionId; onRun: (action: LandingActionId) => void }) {
  const spec = landingAction(action);
  const tone = spec.tone === "gold"
    ? "bg-gold-500 text-navy-900 hover:bg-gold-400"
    : spec.tone === "navy"
      ? "bg-navy-800 text-white hover:bg-navy-700"
      : "border border-navy-200 bg-card text-navy-800 hover:bg-navy-50";
  return (
    <button type="button" onClick={() => onRun(action)} className={`inline-flex h-9 items-center rounded-lg px-3 text-sm font-semibold ${tone}`}>
      {spec.label}
    </button>
  );
}
