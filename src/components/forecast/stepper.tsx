"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Save } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { FORECAST_STEPS, stepIndex } from "@/lib/steps";
import { cn } from "@/lib/utils";

function useCurrent() {
  const pathname = usePathname();
  const { id } = useParams<{ id: string }>();
  const slug = pathname.split("/").pop() ?? "";
  return { id, current: Math.max(stepIndex(slug), 0) };
}

export function Stepper() {
  const { id, current } = useCurrent();
  return (
    <div className="space-y-3">
    <nav aria-label="Forecast steps" className="rounded-xl border bg-card px-4 py-4 sm:px-6">
      <ol className="flex items-start">
        {FORECAST_STEPS.map((step, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li key={step.slug} className={cn("flex items-start", i < FORECAST_STEPS.length - 1 && "flex-1")}>
              <Link
                href={`/forecast/${id}/${step.slug}`}
                aria-current={active ? "step" : undefined}
                className="group flex flex-col items-center gap-2 sm:flex-row sm:items-start sm:gap-3"
              >
                <span
                  className={cn(
                    "tabular flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition-colors",
                    done && "bg-navy-500 text-white",
                    active && "bg-gold-500 text-navy-900 ring-4 ring-gold-100",
                    !done && !active && "bg-navy-50 text-navy-300 group-hover:bg-navy-100",
                  )}
                >
                  {done ? <Check className="size-4" /> : i + 1}
                </span>
                <span className="hidden text-left leading-tight md:block">
                  <span className={cn("block text-sm font-medium", active ? "text-navy-800" : done ? "text-navy-500" : "text-muted-foreground")}>
                    {step.label}
                  </span>
                  <span className="text-xs text-muted-foreground">{step.short}</span>
                </span>
              </Link>
              {i < FORECAST_STEPS.length - 1 && (
                <span className={cn("mx-3 mt-4 h-px flex-1", done ? "bg-navy-500" : "bg-navy-100")} aria-hidden />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
    </div>
  );
}

export function StepFooter() {
  const { id, current } = useCurrent();
  const prev = FORECAST_STEPS[current - 1];
  const next = FORECAST_STEPS[current + 1];
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-6">
      {prev ? (
        <Link href={`/forecast/${id}/${prev.slug}`} className={buttonVariants({ variant: "outline", size: "lg" })}>
          <ArrowLeft /> Back: {prev.label}
        </Link>
      ) : (
        <Link href="/" className={buttonVariants({ variant: "outline", size: "lg" })}>
          <ArrowLeft /> Dashboard
        </Link>
      )}
      <div className="flex gap-2">
        <button className={buttonVariants({ variant: "ghost", size: "lg" })}>
          <Save /> Save draft
        </button>
        {next ? (
          <Link href={`/forecast/${id}/${next.slug}`} className={buttonVariants({ size: "lg" })}>
            Save &amp; continue: {next.label} <ArrowRight />
          </Link>
        ) : (
          <Link href={`/review?forecast=${id}&tab=approval#review-approval`} className={cn(buttonVariants({ size: "lg" }), "bg-gold-500 text-navy-900 hover:bg-gold-400")}>
            Review &amp; submit
          </Link>
        )}
      </div>
    </div>
  );
}
