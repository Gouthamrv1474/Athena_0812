"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, Sparkles, X } from "lucide-react";
import { useTour } from "@/components/tour/tour-context";
import { cn } from "@/lib/utils";

const HIGHLIGHT_CLASSES = ["ring-4", "ring-gold-400", "ring-offset-2", "ring-offset-background"];

export function TourPanel() {
  const { active, step, stepIndex, totalSteps, isFirst, isLast, next, prev, exit } = useTour();
  const highlightedEl = React.useRef<Element | null>(null);

  React.useEffect(() => {
    // Clear any previous highlight before applying the next one.
    if (highlightedEl.current) {
      highlightedEl.current.classList.remove(...HIGHLIGHT_CLASSES);
      highlightedEl.current = null;
    }
    if (!active || !step?.highlightId) return;

    // The target page may still be compiling/mounting after navigation (especially on
    // first visit in dev mode), so poll for the element instead of a single fixed delay.
    let cancelled = false;
    let attempts = 0;
    let retryTimer: ReturnType<typeof setTimeout>;

    const tryHighlight = () => {
      if (cancelled) return;
      const el = document.querySelector(`[data-tour-id="${step.highlightId}"]`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.add(...HIGHLIGHT_CLASSES);
        highlightedEl.current = el;
        return;
      }
      attempts += 1;
      if (attempts < 50) {
        retryTimer = setTimeout(tryHighlight, 100);
      }
    };
    retryTimer = setTimeout(tryHighlight, 100);

    return () => {
      cancelled = true;
      clearTimeout(retryTimer);
    };
  }, [active, step]);

  if (!active || !step) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-4 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:px-0">
      <div className="w-full max-w-sm rounded-2xl border border-gold-300/60 bg-navy-900 p-4 text-white shadow-2xl ring-1 ring-black/10">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-500/20 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-gold-300">
            <Sparkles className="size-3" /> {step.kicker}
          </span>
          <button
            type="button"
            onClick={exit}
            aria-label="Exit demo tour"
            className="rounded-md p-1 text-navy-200 hover:bg-white/10 hover:text-white"
          >
            <X className="size-4" />
          </button>
        </div>

        <h2 className="mt-2 text-base font-bold text-white">{step.title}</h2>

        <ul className="mt-2 space-y-1.5">
          {step.talkingPoints.map((point, i) => (
            <li key={i} className="flex gap-2 text-xs leading-relaxed text-navy-100">
              <span className="mt-1 size-1 shrink-0 rounded-full bg-gold-400" />
              <span>{point}</span>
            </li>
          ))}
        </ul>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <span
                key={i}
                className={cn(
                  "size-1.5 rounded-full transition-colors",
                  i === stepIndex ? "bg-gold-400" : "bg-white/20"
                )}
              />
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={prev}
              disabled={isFirst}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors",
                isFirst ? "cursor-not-allowed text-navy-400" : "text-navy-100 hover:bg-white/10"
              )}
            >
              <ArrowLeft className="size-3.5" /> Back
            </button>
            {isLast ? (
              <button
                type="button"
                onClick={exit}
                className="inline-flex items-center gap-1 rounded-lg bg-gold-500 px-3 py-1.5 text-xs font-bold text-navy-950 hover:bg-gold-400"
              >
                Finish
              </button>
            ) : (
              <button
                type="button"
                onClick={next}
                className="inline-flex items-center gap-1 rounded-lg bg-gold-500 px-3 py-1.5 text-xs font-bold text-navy-950 hover:bg-gold-400"
              >
                Next <ArrowRight className="size-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
