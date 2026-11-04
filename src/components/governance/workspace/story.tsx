"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Eye, FastForward, Play, RotateCcw, Sparkles, Wand2 } from "lucide-react";
import { SandozLockup } from "@/components/layout/brand-mark";
import { Button } from "@/components/ui/button";
import { useGovernance } from "../governance-store";
import { Workspace } from "./workspace";
import { initials } from "./actor-picker";
import { BEATS, CAST, WALKTHROUGH_FORECAST as F } from "@/lib/governance/walkthrough";
import { ACTOR_LABELS, ACTOR_NAMES, canAct } from "@/lib/governance/engine";
import { ROLES, STEP_MAP, rolesFor, type ActorId } from "@/lib/governance/flow";
import { blockers } from "@/lib/governance/step-rules";
import { cn } from "@/lib/utils";

const CAST_ROLE: Partial<Record<ActorId, string>> = {
  stakeholders: "Raises the update request when a launch slips",
  accountable: "Decides, notifies Countries, confirms for Global, tells everyone the outcome",
  "fc-coe": "Sets the baseline, runs technical QA and consolidates",
  country: "Editor Lead: shares the forecast and pushes the submission",
  "country-colead": "Updates the assumptions in the shared file with evidence",
  region: "Reviews each assumption and confirms for Region",
};

function Intro({ onStart }: { onStart: () => void }) {
  const { setActor } = useGovernance();
  return (
    <div className="min-h-screen bg-navy-900 text-white">
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center gap-8 px-6 py-10">
        <SandozLockup subtitle="Forecast governance" />
        <div className="space-y-3">
          <p className="text-xs font-semibold text-gold-300">Guided walkthrough</p>
          <h1 className="text-4xl font-bold tracking-tight">One forecast update, six people</h1>
          <p className="max-w-3xl text-lg text-navy-100">A launch slips. Follow the update to SDZ-Liraglutide from a stakeholder&apos;s request to a new Source-of-Truth version: each person gets their own screen, does their part, and hands off to the next.</p>
        </div>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CAST.map((a, i) => (
            <li key={a} className="flex items-start gap-3 rounded-xl bg-white/8 p-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gold-400 text-sm font-bold text-navy-900">{initials(ACTOR_NAMES[a])}</span>
              <div className="min-w-0 text-sm">
                <p className="font-semibold">{i + 1}. {ACTOR_NAMES[a]}</p>
                <p className="text-xs text-gold-200">{ACTOR_LABELS[a]}</p>
                <p className="mt-1 text-xs text-navy-200">{CAST_ROLE[a]}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="rounded-xl bg-white/8 p-4">
          <p className="text-sm font-semibold">Where this starts</p>
          <ol className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
            <li className="rounded-lg bg-white/10 p-3"><span className="text-gold-300">Done</span><br /><b>Initial</b><br /><span className="text-navy-200">V1 was created, approved and pushed to SANITY.</span></li>
            <li className="rounded-lg bg-white/10 p-3"><span className="text-gold-300">Done</span><br /><b>Before L-3</b><br /><span className="text-navy-200">A yearly update produced V2, with no Country involvement.</span></li>
            <li className="rounded-lg border-2 border-gold-400 p-3"><span className="text-gold-300">Starts here</span><br /><b>After L-3</b><br /><span className="text-navy-200">L-3 has passed, so Countries and Region now take part. This walkthrough covers this phase.</span></li>
          </ol>
          <p className="mt-3 text-xs text-navy-200">The earlier history is already in this forecast&apos;s audit trail. To work the earlier phases yourself, open{" "}
            <Link href="/governance/sdz-daptomycin" onClick={() => setActor("fc-coe")} className="underline">SDZ-Daptomycin (Initial, at I3)</Link> or{" "}
            <Link href="/governance/sdz-edaravone" onClick={() => setActor("accountable")} className="underline">SDZ-Edaravone (Before L-3, at B2)</Link>.</p>
        </div>
        <ul className="list-disc space-y-1 pl-5 text-sm text-navy-100">
          <li>Each step is a real screen. Fill it in yourself, or let the guide fill it in and then submit.</li>
          <li>It includes a rejection loop, automated reminders and the two-button handshake.</li>
          <li>Open queries appear where they matter.</li>
        </ul>
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={onStart} className="h-11 bg-gold-400 px-6 text-base text-navy-900 hover:bg-gold-300"><Play /> Start the walkthrough</Button>
          <Link href="/governance" className="text-sm text-navy-200 underline">Back to the work list</Link>
        </div>
      </div>
    </div>
  );
}

function Finale({ onReplay }: { onReplay: () => void }) {
  const { state, setActor } = useGovernance();
  const c = state.cases[F];
  const v = c.versions[c.versions.length - 1];
  const prev = c.versions[c.versions.length - 2];
  return (
    <div className="flex min-h-screen items-center justify-center bg-navy-900 px-6 py-10 text-white">
      <div className="w-full max-w-3xl space-y-6 rounded-2xl bg-white p-8 text-navy-900 shadow-2xl">
        <SandozLockup tone="dark" subtitle="Walkthrough complete" />
        <h2 className="text-2xl font-bold tracking-tight">One request became a new version of record</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {[{ l: "New Source of Truth", v: v ? `V${v.n}` : "—" }, { l: "2031 net sales", v: v ? `$${v.netSales.toFixed(1)}M` : "—" }, { l: "Change", v: v && prev ? `${v.delta > 0 ? "+" : ""}${v.delta.toFixed(1)}M` : "—" }].map((k) => <div key={k.l} className="rounded-lg border p-3"><p className="text-[10px] font-semibold text-muted-foreground">{k.l}</p><p className="mt-1 text-xl font-bold">{k.v}</p></div>)}
        </div>
        <p className="text-sm text-muted-foreground">It passed through six people, one rejection, automated reminders and a two-way handshake, and every step is in the audit trail ({c.audit.length} entries). Only the final version reached SANITY.</p>
        <div className="flex flex-wrap gap-2">
          <Link href={`/governance/${F}`} onClick={() => setActor("audience")} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"><Eye className="size-4" /> See what the Audience sees</Link>
          <Link href={`/governance/${F}`} onClick={() => setActor("accountable")} className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-4 text-sm font-medium">Open the forecast</Link>
          <Link href="/governance/open-queries" className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-4 text-sm font-medium">Open queries</Link>
          <Button variant="outline" onClick={onReplay}><RotateCcw /> Replay</Button>
        </div>
      </div>
    </div>
  );
}

/** Sticky narration bar: who is acting, what is happening, and the buttons that move the story. */
function StoryBar({ index, onNext }: { index: number; onNext: () => void }) {
  const { state, actor, fillAs, actAs, confirmAs, advance, setActor } = useGovernance();
  const beat = BEATS[index];
  const c = state.cases[F];
  const done = !!beat.done?.(c);
  const p = beat.perform;
  const step = c.stepId ? STEP_MAP[c.stepId] : null;
  const actionId = p?.kind === "act" ? p.actionId : undefined;
  const ready = !!step && !!actionId && !blockers(c, step.id, actionId);
  const offTrack = !done && actor !== beat.actor && !!c.stepId && canAct(state, c, beat.actor);

  return (
    <div className="sticky top-0 z-20 rounded-xl border-2 border-gold-400 bg-navy-900 p-4 text-white shadow-lg">
      <div className="flex flex-wrap items-start gap-4">
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-gold-300">
            <Sparkles className="size-3.5" /> Walkthrough · {index + 1} of {BEATS.length}
            {beat.step && <span className="rounded bg-white/15 px-1.5 py-0.5 text-white">{beat.step}</span>}
            {beat.query && <span className="rounded bg-yellow-300 px-1.5 py-0.5 text-yellow-950">{beat.query}</span>}
          </p>
          <h3 className="text-base font-semibold leading-snug">{beat.title}</h3>
          <p className="flex items-center gap-2 text-xs text-gold-200">
            <span className="flex size-5 items-center justify-center rounded-full bg-gold-400 text-[9px] font-bold text-navy-900">{initials(ACTOR_NAMES[beat.actor])}</span>
            {ACTOR_NAMES[beat.actor]} · {ACTOR_LABELS[beat.actor]} · holds {[...new Set(rolesFor(beat.actor, "afterL3"))].map((r) => ROLES[r].short).join(", ") || "authorised requester"}
          </p>
          <p className="text-sm text-navy-100">{beat.story}</p>
          {beat.lookAt && <p className="flex gap-1.5 text-xs text-gold-200"><Eye className="mt-0.5 size-3.5 shrink-0" /> {beat.lookAt}</p>}
          {offTrack && <p className="text-xs text-amber-200">You switched persona. <button type="button" className="font-semibold underline" onClick={() => setActor(beat.actor)}>Switch back to {ACTOR_NAMES[beat.actor]}</button></p>}
        </div>
        <div className="flex w-full shrink-0 flex-col gap-2 sm:w-60">
          {!done && p?.kind === "act" && (
            <>
              <Button variant="secondary" onClick={() => fillAs(beat.actor, F, actionId)}><Wand2 /> Fill the screen for me</Button>
              <Button disabled={!ready} onClick={() => actAs(beat.actor, F, p.actionId, p.note, p.days)}>Submit as {ACTOR_NAMES[beat.actor].split(" ")[0]}</Button>
              {!ready && <p className="text-[11px] text-navy-300">Fill in the screen (or let me), then submit.</p>}
            </>
          )}
          {!done && p?.kind === "confirm" && <Button onClick={() => confirmAs(beat.actor, F, p.side, p.note)}>Confirm as {ACTOR_NAMES[beat.actor].split(" ")[0]}</Button>}
          {!done && p?.kind === "advance" && <Button onClick={() => advance(p.days)}><FastForward /> Fast-forward {p.days} days</Button>}
          {done && <Button onClick={onNext} className="bg-gold-400 text-navy-900 hover:bg-gold-300">{index === BEATS.length - 1 ? "Finish" : "Continue"} <ArrowRight /></Button>}
        </div>
      </div>
      <div className="mt-3 flex gap-1" aria-hidden>
        {BEATS.map((b, i) => <span key={b.id} className={cn("h-1 flex-1 rounded-full", i < index ? "bg-gold-400" : i === index ? "bg-white" : "bg-white/20")} />)}
      </div>
    </div>
  );
}

/** Full-screen guided story: intro, then the real workspace narrated beat by beat, then a finale. */
export function WalkthroughStage() {
  const { epoch } = useGovernance();
  // A demo reset remounts the stage, so the story returns to the intro with the data.
  return <WalkthroughStory key={epoch} />;
}

function WalkthroughStory() {
  const { startWalkthrough, setActor, clearHandoff } = useGovernance();
  const [index, setIndex] = React.useState(-1);

  const goTo = (i: number) => {
    clearHandoff();
    setIndex(i);
    if (i >= 0 && i < BEATS.length) setActor(BEATS[i].actor);
  };
  const start = () => {
    startWalkthrough(F);
    goTo(0);
  };

  if (index === -1) return <Intro onStart={start} />;
  if (index >= BEATS.length) return <Finale onReplay={start} />;
  const last = index === BEATS.length - 1;
  return (
    <Workspace
      forecastId={F}
      story={{ next: () => goTo(index + 1), bar: <StoryBar index={index} onNext={() => goTo(index + 1)} />, nextLabel: last ? "Finish walkthrough" : undefined }}
    />
  );
}
