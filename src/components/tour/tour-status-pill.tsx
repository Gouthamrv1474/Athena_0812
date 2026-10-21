"use client";

import { usePathname } from "next/navigation";
import { Play } from "lucide-react";
import { useTour } from "@/components/tour/tour-context";

/** Small header affordance to (re)start the persona demo tour. Renders nothing outside /persona routes. */
export function TourStatusPill() {
  const pathname = usePathname();
  const { active, start } = useTour();

  if (!pathname.startsWith("/persona") || active) return null;

  return (
    <button
      type="button"
      onClick={start}
      className="hidden items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground hover:border-gold-400 hover:text-foreground sm:flex"
    >
      <Play className="size-3.5 text-gold-600" /> Demo Tour
    </button>
  );
}
