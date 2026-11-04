"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { TOUR_STEPS, type TourStep } from "@/lib/tour-steps";

type TourContextValue = {
  active: boolean;
  stepIndex: number;
  step: TourStep | null;
  totalSteps: number;
  isFirst: boolean;
  isLast: boolean;
  start: () => void;
  next: () => void;
  prev: () => void;
  exit: () => void;
};

const noop = () => {};

const TourContext = React.createContext<TourContextValue>({
  active: false,
  stepIndex: 0,
  step: null,
  totalSteps: TOUR_STEPS.length,
  isFirst: true,
  isLast: false,
  start: noop,
  next: noop,
  prev: noop,
  exit: noop,
});

const STORAGE_KEY = "athena-persona-tour";

export function TourProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [active, setActive] = React.useState(false);
  const [stepIndex, setStepIndex] = React.useState(0);
  const hydrated = React.useRef(false);

  /* eslint-disable react-hooks/set-state-in-effect -- one-off restore from sessionStorage after hydration */
  React.useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { active?: boolean; stepIndex?: number };
        if (typeof parsed.active === "boolean") setActive(parsed.active);
        if (typeof parsed.stepIndex === "number") setStepIndex(parsed.stepIndex);
      }
    } catch {
      // ignore — sessionStorage unavailable (private mode, etc.)
    }
    hydrated.current = true;
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  React.useEffect(() => {
    if (!hydrated.current) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ active, stepIndex }));
    } catch {
      // ignore
    }
  }, [active, stepIndex]);

  const start = React.useCallback(() => {
    setActive(true);
    setStepIndex(0);
    router.push(TOUR_STEPS[0].route);
  }, [router]);

  const next = React.useCallback(() => {
    const n = Math.min(stepIndex + 1, TOUR_STEPS.length - 1);
    setStepIndex(n);
    router.push(TOUR_STEPS[n].route);
  }, [stepIndex, router]);

  const prev = React.useCallback(() => {
    const n = Math.max(stepIndex - 1, 0);
    setStepIndex(n);
    router.push(TOUR_STEPS[n].route);
  }, [stepIndex, router]);

  const exit = React.useCallback(() => {
    setActive(false);
  }, []);

  const value: TourContextValue = {
    active,
    stepIndex,
    step: active ? TOUR_STEPS[stepIndex] : null,
    totalSteps: TOUR_STEPS.length,
    isFirst: stepIndex === 0,
    isLast: stepIndex === TOUR_STEPS.length - 1,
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
