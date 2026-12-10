"use client";

import { LogOut, RotateCcw } from "lucide-react";
import { useGovernance } from "@/components/governance/governance-store";
import { REVIEW_STORAGE_KEY } from "@/lib/review-identity";
import { clearOwnerFlow } from "@/lib/owner-submission";
import { TOUR_STORAGE_KEY } from "@/components/tour/tour-context";

/** Header controls for the shared demo: put every forecast back to its starting point, or sign out. */
export function DemoControls() {
  const { reset, setActor } = useGovernance();

  const resetDemo = () => {
    if (!window.confirm("Reset the demo? All forecasts go back to their starting steps and the audit trails are cleared.")) return;
    reset();
    setActor("accountable");
    try {
      sessionStorage.removeItem(TOUR_STORAGE_KEY);
      localStorage.removeItem(REVIEW_STORAGE_KEY);
      clearOwnerFlow();
      window.dispatchEvent(new Event("athena-review"));
    } catch {
      // ignore
    }
  };

  const signOut = async () => {
    try {
      clearOwnerFlow();
    } catch {
      // ignore: still leave the session
    }
    try {
      await fetch("/api/logout", { method: "POST" });
    } catch {
      // ignore: still go to the login page
    }
    window.location.href = "/login";
  };

  return (
    <div className="hidden items-center gap-1 md:flex">
      <button
        type="button"
        onClick={resetDemo}
        title="Reset the demo to its starting state"
        className="flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground hover:border-gold-400 hover:text-foreground"
      >
        <RotateCcw className="size-3.5 text-gold-600" /> Reset demo
      </button>
      <button type="button" onClick={signOut} aria-label="Sign out" title="Sign out" className="rounded-lg p-2 text-muted-foreground hover:bg-muted">
        <LogOut className="size-4" />
      </button>
    </div>
  );
}
