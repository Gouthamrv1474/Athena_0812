"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { TOURS, type Tour, type TourId, type TourStep } from "@/lib/tour-steps";

type TourContextValue = {
  active: boolean;
  tourId: TourId | null;
  tour: Tour | null;
  stepIndex: number;
  step: (TourStep & { kicker: string }) | null;
  totalSteps: number;
  isFirst: boolean;
  isLast: boolean;
  start: (id?: TourId) => void;
  next: () => void;
  prev: () => void;
  exit: () => void;
};

const noop = () => {};

const TourContext = React.createContext<TourContextValue>({
  active: false,
  tourId: null,
  tour: null,
  stepIndex: 0,
  step: null,
  totalSteps: 0,
  isFirst: true,
  isLast: false,
  start: noop,
  next: noop,
  prev: noop,
  exit: noop,
});

/** One key for every demo, so a walkthrough can cross module routes. */
export const TOUR_STORAGE_KEY = "athena-tour";

export function TourProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [active, setActive] = React.useState(false);
  const [tourId, setTourId] = React.useState<TourId | null>(null);
  const [stepIndex, setStepIndex] = React.useState(0);
  const hydrated = React.useRef(false);

  /* eslint-disable react-hooks/set-state-in-effect -- one-off restore from sessionStorage after hydration */
  React.useEffect(() => {
    try {
      const raw = sessionStorage.getItem(TOUR_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { active?: boolean; tourId?: TourId; stepIndex?: number };
        const saved = parsed.tourId ? TOURS[parsed.tourId] : undefined;
        if (saved && typeof parsed.stepIndex === "number" && parsed.stepIndex < saved.steps.length) {
          setTourId(saved.id);
          setStepIndex(parsed.stepIndex);
          setActive(Boolean(parsed.active));
        }
      }
    } catch {
      // ignore: sessionStorage unavailable (private mode, etc.)
    }
    hydrated.current = true;
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  React.useEffect(() => {
    if (!hydrated.current) return;
    try {
      sessionStorage.setItem(TOUR_STORAGE_KEY, JSON.stringify({ active, tourId, stepIndex }));
    } catch {
      // ignore
    }
  }, [active, tourId, stepIndex]);

  const tour = tourId ? TOURS[tourId] : null;
  const steps = tour?.steps ?? [];

  const go = React.useCallback(
    (id: TourId, index: number) => {
      setTourId(id);
      setStepIndex(index);
      setActive(true);
      router.push(TOURS[id].steps[index].route);
    },
    [router],
  );

  const start = React.useCallback((id: TourId = "personas") => go(id, 0), [go]);
  const next = React.useCallback(() => {
    if (tourId) go(tourId, Math.min(stepIndex + 1, steps.length - 1));
  }, [go, tourId, stepIndex, steps.length]);
  const prev = React.useCallback(() => {
    if (tourId) go(tourId, Math.max(stepIndex - 1, 0));
  }, [go, tourId, stepIndex]);
  const exit = React.useCallback(() => setActive(false), []);

  const raw = active && tour ? steps[stepIndex] : undefined;
  const value: TourContextValue = {
    active,
    tourId,
    tour,
    stepIndex,
    step: raw && tour ? { ...raw, kicker: raw.kicker ?? `${tour.title} · Step ${stepIndex + 1} of ${steps.length}` } : null,
    totalSteps: steps.length,
    isFirst: stepIndex === 0,
    isLast: steps.length > 0 && stepIndex === steps.length - 1,
    start,
    next,
    prev,
    exit,
  };

  return <TourContext.Provider value={value}>{children}</TourContext.Provider>;
}

export function useTour() {
  return React.useContext(TourContext);
}
