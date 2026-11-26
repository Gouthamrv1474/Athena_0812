"use client";

import { Notice } from "@/components/ui/notice";
import * as React from "react";
import { usePathname } from "next/navigation";
import {
  act as engineAct,
  advanceClock,
  challenge as engineChallenge,
  closeCaseLog as engineCloseCaseLog,
  confirmHandshake,
  fillStep,
  setAiMode as engineSetAiMode,
  runChecks as engineRunChecks,
  setDraft as engineSetDraft,
  setInput as engineSetInput,
  setProposal as engineSetProposal,
  setReview as engineSetReview,
  markL3 as engineMarkL3,
  requestRegionInput as engineRequestRegionInput,
  saveScenario as engineSaveScenario,
  submitScenario as engineSubmitScenario,
  decideScenario as engineDecideScenario,
  deleteScenario as engineDeleteScenario,
  recordNotAligned,
  overrideDeadline as engineOverrideDeadline,
  setProfile as engineSetProfile,
  setSetting as engineSetSetting,
  startCycle as engineStartCycle,
  type GovSettings,
  type GovState,
} from "@/lib/governance/engine";
import { seedState, walkthroughStart } from "@/lib/governance/seed";
import type { PlatformId, SourceId } from "@/lib/governance/project-profile";
import type { ActorId } from "@/lib/governance/flow";

// Bump the version whenever the saved state's shape changes; older saves are then ignored instead of breaking screens.
const STORAGE_KEY = "athena-governance-v5";
const OLD_KEYS = ["athena-governance-v1", "athena-governance-v2", "athena-governance-v3", "athena-governance-v4"];

/** Cheap shape check so a corrupt or outdated save falls back to the seed. */
function looksValid(x: unknown): x is GovState {
  if (!x || typeof x !== "object") return false;
  const s = x as GovState;
  if (!s.settings || typeof s.day !== "number" || !s.cases || !Array.isArray(s.caseLog)) return false;
  return Object.values(s.cases).every((c) => c && c.platform && c.source && c.inputs && c.assumptions && Array.isArray(c.versions) && Array.isArray(c.audit) && c.holders && c.handshake);
}
const ACTOR_KEY = "athena-governance-actor";

/** Set when a submission moved a case to a different step, so the UI can show a handoff before the next screen. */
export type Handoff = { forecastId: string; fromStep: string; toStep: string | null; byActor: ActorId; cycle: number };

type Store = {
  /** Bumps on every demo reset so screens holding their own story state can start over. */
  epoch: number;
  handoff: Handoff | null;
  clearHandoff: () => void;
  state: GovState;
  actor: ActorId;
  setActor: (a: ActorId) => void;
  act: (forecastId: string, actionId: string, note?: string, days?: number) => void;
  confirm: (forecastId: string, side: "global" | "region", note: string) => void;
  /** Same as act / confirm but as an explicit actor (used by the guided walkthrough). */
  actAs: (actor: ActorId, forecastId: string, actionId: string, note?: string, days?: number, autofill?: boolean) => void;
  /** Screen data (see engine.ts). All of these are no-ops unless the acting role holds the current step. */
  setInput: (forecastId: string, step: string, key: string, value: unknown) => void;
  setDraft: (forecastId: string, assumptionId: string, value: number, note?: string) => void;
  setProposal: (forecastId: string, country: string, assumptionId: string, value: number | null, evidence?: string) => void;
  setReview: (forecastId: string, country: string, assumptionId: string, status: "accepted" | "rejected" | null, comment?: string) => void;
  runChecks: (forecastId: string, step: "B5" | "A10") => void;
  fill: (forecastId: string, actionId?: string) => void;
  fillAs: (actor: ActorId, forecastId: string, actionId?: string) => void;
  confirmAs: (actor: ActorId, forecastId: string, side: "global" | "region", note: string, ack?: boolean) => void;
  startWalkthrough: (forecastId: string, mode?: "full" | "after") => void;
  /** Q5: alignment is required. Records that Global and Region have not aligned yet (the handshake stays open). */
  notAligned: (forecastId: string, note: string) => void;
  /** Q1: the Forecast Owner modifies or negotiates the due date the Country team proposed. */
  overrideDeadline: (forecastId: string, days: number, note?: string) => void;
  challenge: (forecastId: string, note: string) => void;
  startCycle: (forecastId: string) => void;
  markL3: (forecastId: string) => void;
  setProfile: (forecastId: string, p: { platform?: PlatformId; source?: SourceId }) => void;
  setAiMode: (mode: "normal" | "degraded") => void;
  setSetting: <K extends keyof GovSettings>(key: K, value: GovSettings[K]) => void;
  requestRegionInput: (forecastId: string, product: string, region: string, request: string) => void;
  /** 5.12: personal scenarios. They never change the working forecast or the Source of Truth. */
  saveScenario: (forecastId: string, name: string, changes: Record<string, number>) => void;
  submitScenario: (forecastId: string, scenarioId: string) => void;
  decideScenario: (forecastId: string, scenarioId: string, decision: "promote" | "return", note: string) => void;
  deleteScenario: (forecastId: string, scenarioId: string) => void;
  closeCaseLog: (caseId: string, feedback: string, impact: string) => void;
  advance: (days: number) => void;
  reset: () => void;
};

const Ctx = React.createContext<Store | null>(null);

const VALID_ACTORS: ActorId[] = ["accountable", "fc-coe", "region", "country", "country-colead", "stakeholders", "governance", "audience"];

export function GovernanceProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<GovState>(() => seedState());
  const [picked, setActorState] = React.useState<ActorId>("accountable");
  const [hydrated, setHydrated] = React.useState(false);
  const [handoff, setHandoff] = React.useState<Handoff | null>(null);
  const [epoch, setEpoch] = React.useState(0);
  const [notice, setNotice] = React.useState<null | "unreadable" | "unsaved">(null);
  const stateRef = React.useRef(state);
  const pathname = usePathname();

  // Restore saved demo state after mount (the server render always uses the seed).
  /* eslint-disable react-hooks/set-state-in-effect -- one-off restore from localStorage after hydration */
  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      OLD_KEYS.forEach((k) => window.localStorage.removeItem(k));
      if (raw) {
        let parsed: unknown = null;
        try {
          parsed = JSON.parse(raw);
        } catch {
          // handled below: not valid JSON
        }
        if (looksValid(parsed)) setState(parsed);
        else {
          // The saved copy is damaged. Start from the sample data and say so, instead of resetting silently.
          window.localStorage.removeItem(STORAGE_KEY);
          setNotice("unreadable");
        }
      }
      const a = window.localStorage.getItem(ACTOR_KEY) as ActorId | null;
      if (a && VALID_ACTORS.includes(a)) setActorState(a);
    } catch {
      // storage unavailable: keep the seed; the save effect below reports it if saving fails too
    }
    setHydrated(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  React.useEffect(() => {
    stateRef.current = state;
  }, [state]);

  React.useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Quota full or private browsing: the demo keeps working, but changes will not survive a reload.
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reporting a failed save to the user
      setNotice("unsaved");
    }
  }, [state, hydrated]);

  const setActor = React.useCallback((a: ActorId) => {
    setActorState(a);
    try {
      window.localStorage.setItem(ACTOR_KEY, a);
    } catch {
      // ignore
    }
  }, []);

  // Persona dashboards drive the acting role (keeps "Country Co-lead" if already chosen).
  const pathSlug = pathname.match(/^\/persona\/([a-z-]+)/)?.[1] as ActorId | undefined;
  const actor: ActorId =
    pathSlug && VALID_ACTORS.includes(pathSlug) ? (pathSlug === "country" && picked === "country-colead" ? picked : pathSlug) : picked;

  // Submissions that move a case on go through here so a handoff can be shown.
  const commit = React.useCallback((id: string, by: ActorId, produce: (s: GovState) => GovState) => {
    const cur = stateRef.current;
    const next = produce(cur);
    if (next === cur) return;
    stateRef.current = next;
    setState(next);
    const before = cur.cases[id];
    const after = next.cases[id];
    if (before?.stepId && after && after.stepId !== before.stepId) {
      setHandoff({ forecastId: id, fromStep: before.stepId, toStep: after.stepId, byActor: by, cycle: before.cycle });
    }
  }, []);

  const store = React.useMemo<Store>(
    () => ({
      state,
      actor,
      setActor,
      epoch,
      handoff,
      clearHandoff: () => setHandoff(null),
      act: (id, actionId, note, days) => commit(id, actor, (s) => engineAct(s, id, { actor, actionId, note, days })),
      actAs: (who, id, actionId, note, days, autofill) => commit(id, who, (s) => engineAct(s, id, { actor: who, actionId, note, days, autofill })),
      setInput: (id, step, key, value) => setState((s) => engineSetInput(s, id, { actor, step, key, value })),
      setDraft: (id, assumptionId, value, note) => setState((s) => engineSetDraft(s, id, { actor, assumptionId, value, note })),
      setProposal: (id, country, assumptionId, value, evidence) => setState((s) => engineSetProposal(s, id, { actor, country, assumptionId, value, evidence })),
      setReview: (id, country, assumptionId, status, comment) => setState((s) => engineSetReview(s, id, { actor, country, assumptionId, status, comment })),
      runChecks: (id, step) => setState((s) => engineRunChecks(s, id, { actor, step })),
      fill: (id, actionId) => setState((s) => fillStep(s, id, { actor, actionId })),
      fillAs: (who, id, actionId) => setState((s) => fillStep(s, id, { actor: who, actionId })),
      confirmAs: (who, id, side, note, ack) => commit(id, who, (s) => confirmHandshake(s, id, { actor: who, side, note, ack })),
      startWalkthrough: (id, mode) => {
        setHandoff(null);
        setState((s) => walkthroughStart(s, id, mode));
      },
      confirm: (id, side, note) => commit(id, actor, (s) => confirmHandshake(s, id, { actor, side, note })),
      notAligned: (id, note) => setState((s) => recordNotAligned(s, id, { actor, note })),
      overrideDeadline: (id, days, note) => setState((s) => engineOverrideDeadline(s, id, { actor, days, note })),
      challenge: (id, note) => setState((s) => engineChallenge(s, id, { actor, note })),
      startCycle: (id) => setState((s) => engineStartCycle(s, id, { actor })),
      markL3: (id) => setState((s) => engineMarkL3(s, id, { actor })),
      setProfile: (id, p) => setState((s) => engineSetProfile(s, id, p)),
      setAiMode: (mode) => setState((s) => engineSetAiMode(s, mode)),
      setSetting: (key, value) => setState((s) => engineSetSetting(s, key, value)),
      requestRegionInput: (id, product, region, request) =>
        setState((s) => engineRequestRegionInput(s, id, { actor, product, region, feedbackRequest: request })),
      saveScenario: (id, name, changes) => setState((s) => engineSaveScenario(s, id, { actor, name, changes })),
      submitScenario: (id, scenarioId) => setState((s) => engineSubmitScenario(s, id, { actor, scenarioId })),
      decideScenario: (id, scenarioId, decision, note) => setState((s) => engineDecideScenario(s, id, { actor, scenarioId, decision, note })),
      deleteScenario: (id, scenarioId) => setState((s) => engineDeleteScenario(s, id, { actor, scenarioId })),
      closeCaseLog: (caseId, feedback, impact) => setState((s) => engineCloseCaseLog(s, caseId, { actor, feedback, impact })),
      advance: (days) => setState((s) => advanceClock(s, days)),
      reset: () => {
        setHandoff(null);
        setEpoch((e) => e + 1);
        setState(seedState());
        try {
          window.localStorage.removeItem(STORAGE_KEY);
        } catch {
          // ignore
        }
      },
    }),
    [state, actor, setActor, handoff, commit, epoch],
  );

  return (
    <Ctx.Provider value={store}>
      {children}
      {notice && (
        <div className="fixed bottom-4 left-4 z-50 w-[min(30rem,calc(100%-2rem))] shadow-lg">
          {notice === "unreadable" ? (
            <Notice tone="warning" title="Your saved demo data could not be read" onDismiss={() => setNotice(null)}>
              We started again from the sample data, so earlier changes are not shown. You can carry on as normal.
            </Notice>
          ) : (
            <Notice tone="warning" title="Your changes cannot be saved in this browser" onDismiss={() => setNotice(null)}>
              The demo still works, but changes will be lost when you reload. Allow site data for this page, or leave private browsing, to keep them.
            </Notice>
          )}
        </div>
      )}
    </Ctx.Provider>
  );
}

export function useGovernance() {
  const v = React.useContext(Ctx);
  if (!v) throw new Error("useGovernance must be used inside GovernanceProvider");
  return v;
}
