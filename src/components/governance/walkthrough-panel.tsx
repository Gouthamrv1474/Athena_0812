"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, ChevronUp, Eye, MousePointerClick, Play, RotateCcw, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGovernance } from "./governance-store";
import { BEATS, CAST, WALKTHROUGH_FORECAST } from "@/lib/governance/walkthrough";
import { ACTOR_LABELS, ACTOR_NAMES } from "@/lib/governance/engine";
import { PHASES, ROLES, rolesFor, type ActorId } from "@/lib/governance/flow";
import { cn } from "@/lib/utils";

const CAST_SHORT: Partial<Record<ActorId, string>> = {
  stakeholders: "Stakeholder",
  accountable: "Forecast Owner",
  "fc-coe": "CoE",
  country: "Country Lead",
  "country-colead": "Co-lead",
  region: "Region",
};

/** Floating guide that walks one After L-3 cycle across personas, switching "Acting as" at every beat. */
export function WalkthroughPanel({ onClose }: { onClose: () => void }) {
  const { state, actor, setActor, actAs, confirmAs, advance, startWalkthrough } = useGovernance();
  const c = state.cases[WALKTHROUGH_FORECAST];
  // -1 = intro, BEATS.length = finale
  const [index, setIndex] = React.useState(-1);
  const [min, setMin] = React.useState(false);

  const beat = index >= 0 && index < BEATS.length ? BEATS[index] : null;
  const done = beat ? !!beat.done?.(c) : false;

  const goTo = (i: number) => {
    setIndex(i);
    if (i >= 0 && i < BEATS.length) setActor(BEATS[i].actor);
  };

  const start = () => {
    startWalkthrough(WALKTHROUGH_FORECAST);
    goTo(0);
  };

  const perform = () => {
    if (!beat?.perform) return;
    const p = beat.perform;
    if (p.kind === "act") actAs(beat.actor, WALKTHROUGH_FORECAST, p.actionId, p.note, p.days, true);
    else if (p.kind === "confirm") confirmAs(beat.actor, WALKTHROUGH_FORECAST, p.side, p.note);
    else advance(p.days);
  };

  const offTrack = beat && !done && actor !== beat.actor;

  return (
    <aside
      aria-label="Guided walkthrough"
      className="rounded-xl border border-gold-300 bg-card shadow-md"
    >
      <header className="flex items-center gap-2 rounded-t-xl bg-navy-800 px-3.5 py-2.5 text-white">
        <Sparkles className="size-4 text-gold-300" />
        <p className="flex-1 text-xs font-semibold">
          Guided walkthrough · After L-3 update
          {beat && <span className="ml-1.5 font-normal text-navy-200">{index + 1} / {BEATS.length}</span>}
        </p>
        <button type="button" onClick={() => setMin(!min)} aria-label={min ? "Expand" : "Minimise"} className="rounded p-1 hover:bg-white/10">
          {min ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
        </button>
        <button type="button" onClick={onClose} aria-label="Close walkthrough" className="rounded p-1 hover:bg-white/10">
          <X className="size-4" />
        </button>
      </header>

      {!min && (
        <div className="space-y-3 p-4 text-sm">
          {/* Cast strip: who is on stage */}
          <ol className="flex flex-wrap items-center gap-1" aria-label="People in this walkthrough">
            {CAST.map((a, i) => (
              <li key={a} className="flex items-center gap-1">
                {i > 0 && <ArrowRight className="size-3 text-muted-foreground" />}
                <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-semibold", beat && beat.actor === a ? "border-gold-500 bg-gold-100 text-gold-900" : "text-muted-foreground")}>
                  {CAST_SHORT[a]}
                </span>
              </li>
            ))}
          </ol>

          {index === -1 && (
            <>
              <h3 className="text-base font-semibold text-navy-900">One forecast update, five people</h3>
              <p className="text-muted-foreground">
                Follow a single update to <b>SDZ-Liraglutide</b> from a stakeholder&apos;s request to a new Source-of-Truth version, as it passes between the Forecast Owner, CoE, Country Lead and Co-lead, and Region. The app switches to the right person at each step.
              </p>
              <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                <li>Use <b>Do it for me</b> to fill the screen and submit in one click, or fill in each screen yourself.</li>
                <li>It includes a rejection loop, automated reminders and the two-button handshake.</li>
                <li>Open queries show up where they matter.</li>
              </ul>
              <Button onClick={start} className="h-9 w-full"><Play /> Start the walkthrough</Button>
            </>
          )}

          {beat && (
            <>
              <div>
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {beat.step && <span className="rounded bg-navy-100 px-1.5 py-0.5 text-navy-800">{beat.step}</span>}
                  {PHASES.afterL3.short}
                  {beat.query && <span className="rounded bg-yellow-300 px-1.5 py-0.5 text-yellow-950">{beat.query}</span>}
                </p>
                <h3 className="mt-1 text-base font-semibold leading-snug text-navy-900">{beat.title}</h3>
              </div>

              <div className="flex items-center gap-2.5 rounded-lg bg-muted/50 p-2">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-navy-800 text-xs font-bold text-gold-300">
                  {ACTOR_NAMES[beat.actor].split(" ").map((w) => w[0]).slice(0, 2).join("")}
                </span>
                <div className="min-w-0 text-xs">
                  <p className="font-semibold text-navy-900">{ACTOR_NAMES[beat.actor]} · {ACTOR_LABELS[beat.actor]}</p>
                  <p className="truncate text-muted-foreground">
                    Holds: {[...new Set(rolesFor(beat.actor, "afterL3"))].map((r) => ROLES[r].short).join(", ") || "authorised requester"}
                  </p>
                </div>
              </div>

              <p className="text-muted-foreground">{beat.story}</p>
              {beat.lookAt && (
                <p className="flex gap-1.5 text-xs text-navy-700"><Eye className="mt-0.5 size-3.5 shrink-0" /> {beat.lookAt}</p>
              )}
              {beat.handoff && <p className="flex gap-1.5 text-xs font-medium text-gold-800"><ArrowRight className="mt-0.5 size-3.5 shrink-0" /> {beat.handoff}</p>}

              {offTrack && (
                <p className="rounded-lg border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">
                  You are acting as {ACTOR_LABELS[actor]}. <button type="button" className="font-semibold underline" onClick={() => setActor(beat.actor)}>Switch back to {ACTOR_NAMES[beat.actor]}</button> to continue.
                </p>
              )}

              <div className="flex items-center gap-2">
                <Button variant="outline" disabled={done || !beat.perform} onClick={perform}>
                  <MousePointerClick /> Do it for me
                </Button>
                <Button className="ml-auto" disabled={!done} onClick={() => goTo(index + 1)}>
                  {index === BEATS.length - 1 ? "Finish" : "Next"} <ArrowRight />
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">{done ? "Done. Look at the page, then go to the next step." : "Or do it yourself on the task screen at the left."}</p>
            </>
          )}

          {index === BEATS.length && (
            <>
              <h3 className="text-base font-semibold text-navy-900">That was one full cycle</h3>
              <p className="text-muted-foreground">
                One request became a new version through five roles, one rejection, automated reminders, a two-button handshake and an automatic push to SANITY, all in the audit trail below the diagram.
              </p>
              <ul className="space-y-1.5 text-xs">
                <li><Link href="/persona/audience" className="font-medium text-navy-600 underline">See what the read-only Audience persona sees</Link>: only the new Source-of-Truth version.</li>
                <li><Link href="/governance/open-queries" className="font-medium text-navy-600 underline">Open queries</Link>: flip Q5, Q8 or Q1 and replay to see the other reading.</li>
                <li><Link href="/governance" className="font-medium text-navy-600 underline">All forecast cases</Link>: the other five forecasts sit at different steps.</li>
              </ul>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => { startWalkthrough(WALKTHROUGH_FORECAST); goTo(0); }}><RotateCcw /> Replay</Button>
                <Button className="ml-auto" onClick={onClose}>Close</Button>
              </div>
            </>
          )}
        </div>
      )}
    </aside>
  );
}
