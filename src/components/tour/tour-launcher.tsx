"use client";

import { Play } from "lucide-react";
import { useTour } from "@/components/tour/tour-context";
import type { TourId } from "@/lib/tour-steps";

export function TourLauncher({ tourId = "personas", label = "Start Demo Tour" }: { tourId?: TourId; label?: string }) {
  const { start } = useTour();
  return (
    <button
      type="button"
      onClick={() => start(tourId)}
      className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-3.5 py-2 text-xs font-bold text-gold-300 shadow-xs transition-colors hover:bg-navy-700"
    >
      <Play className="size-3.5" /> {label}
    </button>
  );
}
