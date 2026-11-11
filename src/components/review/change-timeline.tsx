"use client";

import { ArrowDown, ArrowRight, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCell, formatReviewDifference } from "@/lib/review-data";

/** Compact value text: the unit sits in the parameter title, except percentages. */
export const cellText = formatCell;

/** Names the markets an edit applied to: "France & Italy", "Germany, France & Spain". Four or more are counted, with their names when `full`. */
export function marketsLabel(countries: string[], full = false) {
  if (countries.length <= 1) return countries[0] ?? "";
  if (countries.length <= 3) return `${countries.slice(0, -1).join(", ")} & ${countries.at(-1)}`;
  return full ? `${countries.length} markets: ${countries.join(", ")}` : `${countries.length} markets`;
}

const AVATAR_TONES = ["bg-[#1f4e9c]", "bg-[#0f766e]", "bg-[#9a5b00]", "bg-[#6d3fa0]", "bg-[#b4234a]", "bg-[#3b5b7a]"];
/** Initials in a colour that is the same for the same person everywhere. */
export function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const tone = AVATAR_TONES[[...name].reduce((total, char) => total + char.charCodeAt(0), 0) % AVATAR_TONES.length];
  return <span aria-hidden="true" className={cn("flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white", tone, className)}>{initials}</span>;
}

/**
 * "Before → after" with the size of the move. `labelled` writes BEFORE and AFTER above the values so they can be read at a glance.
 */
export function ValueChange({ before, after, unit, labelled = false }: { before: number | string; after: number | string; unit: string; labelled?: boolean }) {
  const delta = typeof before === "number" && typeof after === "number" || unit === "date" ? formatReviewDifference(before, after, unit) : "";
  const shown = delta && delta !== "Changed" && delta !== "Unchanged" ? delta : "";
  const from = typeof before === "number" ? before : Date.parse(String(before));
  const to = typeof after === "number" ? after : Date.parse(String(after));
  const direction = shown && Number.isFinite(from) && Number.isFinite(to) && from !== to ? (to > from ? "up" : "down") : null;
  const change = shown && <span className="inline-flex items-center gap-0.5 self-center rounded bg-[var(--review-pale)] px-1.5 py-0.5 text-xs font-semibold text-[var(--review-blue)]">{direction === "up" && <ArrowUp aria-label="Increased" className="size-3" strokeWidth={3} />}{direction === "down" && <ArrowDown aria-label="Decreased" className="size-3" strokeWidth={3} />}{shown}</span>;
  if (labelled) return <span className="inline-flex flex-wrap items-stretch gap-2 tabular-nums">
    <span className="rounded-lg border bg-muted/50 px-2.5 py-1"><span className="block text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Before</span><span className="text-base font-semibold text-[var(--review-text)]">{cellText(before, unit)}</span></span>
    <ArrowRight aria-hidden="true" className="size-4 self-center text-[var(--review-blue)]" strokeWidth={2.5} /><span className="sr-only"> changed to </span>
    <span className="rounded-lg border border-[var(--review-teal)]/50 bg-[var(--review-teal-soft)] px-2.5 py-1"><span className="block text-[10px] font-bold uppercase tracking-wide text-[var(--review-teal)]">After</span><span className="text-base font-bold text-[var(--review-ink)]">{cellText(after, unit)}</span></span>
    {change}
  </span>;
  return <span className="inline-flex flex-wrap items-center gap-2 rounded-lg border bg-muted/40 px-2.5 py-1 text-sm tabular-nums">
    <span className="text-muted-foreground">{cellText(before, unit)}</span>
    <ArrowRight aria-hidden="true" className="size-4 text-[var(--review-blue)]" strokeWidth={2.5} /><span className="sr-only"> changed to </span>
    <span className="font-bold text-[var(--review-ink)]">{cellText(after, unit)}</span>
    {change}
  </span>;
}
