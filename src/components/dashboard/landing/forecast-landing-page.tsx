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
import { coOwnerInboxItem, consumeCoOwnerDecision, consumeFreshOwnerSubmission, ownerInboxItem, readDecisions, readOwnerSubmission, recordOwnerDecision, type TrackedSubmission } from "@/lib/owner-submission";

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
    if (personaId === "owner" && fresh) {
      setNotice({
        tone: "success",
        title: "Forecast submitted",
        body: `${fresh.name} is in Waiting on me. Review Submission lets the Forecast Owner accept it.`,
      });
      return;
    }
    const decided = saved.find((item) => item.product === decidedProduct);
    if (personaId === "co-owner" && decided?.decision) {
      setNotice({
        tone: decided.decision === "approved" ? "success" : "info",
        title: decided.decision === "approved" ? "Forecast approved" : "Forecast rejected",
        body: `${decided.name} is at the top of Waiting on me with status ${decided.decision === "approved" ? "Approved" : "Rejected"}.`,
      });
      return;
    }
    setNotice(null);
  }, [config, personaId]);

  const activeTab = config.tabs.find((item) => item.id === tab) ?? config.tabs[0];
  const decidedProducts = new Set(decisions.map((item) => item.product));
  const pendingRow = submitted && !submitted.decision && !decidedProducts.has(submitted.product) ? ownerInboxItem(submitted) : null;
  const source = personaId === "owner"
    ? [
        ...(pendingRow ? [pendingRow] : []),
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
  const visible = source.filter((item) => personaId === "owner" || item.views.includes(activeTab.id));

  const deny = (action: LandingActionId) => {
    setNotice({
      tone: "error",
      title: "You cannot do that",
      body: `${config.roleLabel} does not have permission to ${landingAction(action).label.toLowerCase()}.`,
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
      setNotice({ tone: "info", title: "Export stays on this page", body: "A file download is not part of this landing-page phase." });
      return;
    }
    if (action === "open-forecast" && item?.href) {
      router.push(item.href);
      return;
    }
    if ((action === "continue-forecast" || action === "edit-forecast") && item?.href) {
      router.push(item.href);
      return;
    }
    setNotice({
      tone: "success",
      title: landingAction(action).label,
      body: item
        ? `${item.name} is marked for “${landingAction(action).label}”. This phase does not write the forecast.`
        : "This phase does not run the forecast workflow.",
    });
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
        <Notice tone={notice.tone} title={notice.title} onDismiss={() => setNotice(null)}>
          {notice.body}
        </Notice>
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
            setNotice({
              tone: "success",
              title: landingAction(action).label,
              body: `${panel.item.name} keeps country validation separate from Forecast Owner approval. Nothing is published from this screen.`,
            });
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
            if (action === "open-forecast" && panel.item.href) {
              router.push(panel.item.href);
              return;
            }
            if (action === "approve" || action === "reject") {
              recordOwnerDecision(action === "approve" ? "approved" : "rejected", panel.item);
              setSubmitted(readOwnerSubmission());
              setDecisions(readDecisions());
            }
            const outcome = action === "approve" ? "Approved by the Forecast Owner. The Co-owner list now shows Approved." : action === "reject" ? "Rejected by the Forecast Owner. The Co-owner list now shows Rejected." : "Sent back for changes. Country validation is unchanged.";
            setNotice({ tone: "success", title: landingAction(action).label, body: `${panel.item.name}: ${outcome}` });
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
            <p className="mt-1 text-sm text-muted-foreground">Country validation does not approve this forecast. Final approval, rejection, or a change request stays with the Forecast Owner.</p>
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
