"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Play, Presentation } from "lucide-react";
import { useTour } from "@/components/tour/tour-context";
import { TOURS, tourForPath } from "@/lib/tour-steps";

/** Header affordances: start the walkthrough for the module you are in, and a link to the demo hub. */
export function TourStatusPill() {
  const pathname = usePathname();
  const { active, start } = useTour();
  const tourId = tourForPath(pathname);

  return (
    <div className="hidden items-center gap-2 sm:flex">
      {tourId && !active && (
        <button
          type="button"
          onClick={() => start(tourId)}
          className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground hover:border-gold-400 hover:text-foreground"
        >
          <Play className="size-3.5 text-gold-600" /> {TOURS[tourId].title} walkthrough
        </button>
      )}
      <Link
        href="/demos"
        className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground hover:border-gold-400 hover:text-foreground"
      >
        <Presentation className="size-3.5 text-gold-600" /> Demos
      </Link>
    </div>
  );
}
