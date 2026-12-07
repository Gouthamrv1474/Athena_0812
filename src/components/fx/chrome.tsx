"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { CYCLE, getForecast } from "@/lib/forecast-data";
import { FORECAST_STEPS, SETUP_STEPS, WORKSPACE_STEPS, nextStep, stepHref } from "@/lib/steps";
import { Badge, Button, Card, Icon, RequiredPill, Tag, buttonClass } from "./ui";

/** Wraps every Figma-flow screen: Inter font and the design's page background. */
export function FlowFrame({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-[85rem] font-inter text-sm text-ink-600">{children}</div>;
}

export function Breadcrumb({ trail }: { trail: string[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="flex items-center gap-2 text-xs leading-4 font-medium text-ink-500">
        <li>
          <Link href="/" aria-label="Home" className="inline-flex">
            <Icon name="home" />
          </Link>
        </li>
        {trail.map((t, i) => (
          <li key={t} aria-current={i === trail.length - 1 ? "page" : undefined} className={cn("flex items-center gap-2 before:content-['/']", i === trail.length - 1 && "font-semibold text-brand-500")}>
            {t}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** "All changes autosaved at <time>"; re-stamps on any form edit in the page. */
export function Autosave() {
  const [time, setTime] = React.useState("");
  React.useEffect(() => {
    const stamp = () => setTime(new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }));
    stamp();
    document.addEventListener("input", stamp);
    document.addEventListener("change", stamp);
    return () => {
      document.removeEventListener("input", stamp);
      document.removeEventListener("change", stamp);
    };
  }, []);
  return <p className="text-xs leading-4 text-ink-600">All changes autosaved{time && <> at <time>{time}</time></>}</p>;
}

/** Sticky bottom bar: autosave status left, actions right. */
export function ActionBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-5 mt-6 flex flex-col gap-4 border-t border-line-200 bg-white/90 px-5 py-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between lg:-mx-8 lg:px-8">
      <Autosave />
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">{children}</div>
    </div>
  );
}

/** Primary button label per setup step. */
const NEXT_LABEL: Record<string, string> = {
  scope: "Next Step: Launch Details",
  "launch-lifecycle": "Next Step: Volume & SKU Details",
  "sku-pack": "Next Step: Market & Channel Segmentation",
  "market-channel": "Next Step: Assign Co-owners",
  "assign-co-owners": "Notify Co-owners & Create Forecast",
};

function SetupStepItems({ id, slug, layout }: { id: string; slug: string; layout: "side" | "top" }) {
  const current = SETUP_STEPS.findIndex((s) => s.slug === slug);
  return (
    <>
      {SETUP_STEPS.map((s, i) => {
        const done = i < current;
        const active = i === current;
        const marker = (
          <span
            className={cn(
              "relative z-[1] inline-flex size-7 flex-none items-center justify-center rounded-full border-2 border-line-300 bg-white text-xs leading-4 font-semibold text-ink-400",
              done && "border-brand-600 bg-brand-600",
              active && "border-brand-600 bg-brand-600 font-bold text-white shadow-fx-step",
            )}
          >
            {done ? <Icon name="check" /> : i + 1}
          </span>
        );
        const title = (
          <span
            className={cn(
              "text-xs leading-4 font-medium whitespace-nowrap text-ink-500",
              layout === "side" && "lg:whitespace-normal",
              done && "font-semibold text-brand-600",
              active && layout === "side" && "-ms-1.5 rounded-fx-sm bg-brand-100 px-3 py-2 font-bold tracking-[-0.025em] text-brand-600 lg:flex-1",
              active && layout === "top" && "font-bold text-brand-600",
            )}
          >
            {s.label}
            {done && <span className="sr-only"> (completed)</span>}
          </span>
        );
        const body = done ? (
          <Link href={stepHref(id, s.slug)} className="group flex items-center gap-2.5">
            {marker}
            <span className="group-hover:underline">{title}</span>
          </Link>
        ) : (
          <span className="flex items-center gap-2.5">
            {marker}
            {title}
          </span>
        );
        return (
          <li
            key={s.slug}
            aria-current={active ? "step" : undefined}
            className={cn(
              layout === "side" && "relative flex flex-none items-center gap-3.5 lg:pb-7 lg:last:pb-0",
              layout === "side" && i < SETUP_STEPS.length - 1 && "lg:before:absolute lg:before:inset-y-7 lg:before:start-[13px] lg:before:w-0.5 lg:before:rounded-full lg:before:bg-line-200 lg:before:content-['']",
              layout === "top" && "flex flex-none items-center",
            )}
          >
            {layout === "top" && active ? (
              <span className="relative inline-flex rounded-xl border border-dashed border-gold-400 bg-white px-3 py-2">
                <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-gold-100 px-2 py-0.5 text-[9px] font-bold tracking-[0.08em] text-gold-800 uppercase">New step</span>
                {body}
              </span>
            ) : (
              body
            )}
          </li>
        );
      })}
    </>
  );
}

function SetupStepper({ id, slug }: { id: string; slug: string }) {
  return (
    <aside aria-labelledby="steps-title" className="flex min-w-0 flex-col gap-5">
      <h2 id="steps-title" className="text-sm leading-5 font-bold tracking-[-0.025em] text-ink-900">
        Forecast Setup Steps
      </h2>
      <ol className="flex gap-6 overflow-x-auto px-1 py-2 lg:flex-col lg:gap-0 lg:overflow-visible lg:py-0 lg:ps-1">
        <SetupStepItems id={id} slug={slug} layout="side" />
      </ol>
    </aside>
  );
}

function SetupStepperTop({ id, slug }: { id: string; slug: string }) {
  return (
    <nav aria-labelledby="steps-title" className="mb-6">
      <h2 id="steps-title" className="text-sm leading-5 font-bold tracking-[-0.025em] text-ink-900">
        Forecast Setup Steps
      </h2>
      <ol className="mt-4 flex items-center gap-x-7 gap-y-4 overflow-x-auto pt-3 pb-1">
        <SetupStepItems id={id} slug={slug} layout="top" />
      </ol>
    </nav>
  );
}

/**
 * Setup-phase screen: breadcrumb, side stepper, white form card and the action bar.
 * `children` is the card body; it sits inside a <form> whose submit goes to the next step.
 */
export function SetupPage({
  id,
  slug,
  title,
  subtitle,
  children,
  stepper = "side",
}: {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  stepper?: "side" | "top";
}) {
  const router = useRouter();
  const next = nextStep(slug);
  const formId = `${slug}-form`;
  const card = (
    <Card role="group" aria-labelledby="scope-title" className="flex flex-col gap-7">
      <div className="flex flex-col items-start gap-4 md:flex-row md:flex-wrap md:justify-between">
        <div className="max-w-[37.625rem]">
          <h1 id="scope-title" className="text-2xl leading-8 font-bold tracking-[-0.025em] text-ink-900">{title}</h1>
          <p className="mt-1 text-xs leading-4 text-ink-500">{subtitle}</p>
        </div>
        <RequiredPill />
      </div>
      <form
        id={formId}
        className="flex flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          router.push(stepHref(id, next.slug));
        }}
      >
        {children}
      </form>
    </Card>
  );
  const actions = (
    <ActionBar>
      <Button variant="secondary" type="reset" form={formId}>Clear</Button>
      <Button type="submit" form={formId}>
        {NEXT_LABEL[slug]} <Icon name="arrow-right" />
      </Button>
    </ActionBar>
  );
  if (stepper === "top") {
    return (
      <FlowFrame>
        <Breadcrumb trail={["Forecast Setup"]} />
        <SetupStepperTop id={id} slug={slug} />
        {card}
        {actions}
      </FlowFrame>
    );
  }
  return (
    <FlowFrame>
      <Breadcrumb trail={["Forecast Setup"]} />
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="min-w-0 lg:col-span-3">
          <SetupStepper id={id} slug={slug} />
        </div>
        <div className="min-w-0 lg:col-span-9">{card}</div>
      </div>
      {actions}
    </FlowFrame>
  );
}

function ProgressStrip({ id, slug }: { id: string; slug: string }) {
  const current = WORKSPACE_STEPS.findIndex((s) => s.slug === slug);
  return (
    <ol className="relative flex items-center overflow-x-auto px-5 py-4">
      {WORKSPACE_STEPS.map((s, i) => {
        const done = i < current;
        const active = i === current;
        const body = (
          <>
            <span
              className={cn(
                "inline-flex size-7 flex-none items-center justify-center rounded-full border border-line-300 bg-white text-xs font-semibold text-ink-400",
                done && "border-success-600 bg-success-600 shadow-[0_0_0_4px_var(--color-success-ring)]",
                active && "border-info-500 bg-info-500 font-bold text-white shadow-[0_0_0_4px_var(--color-info-ring)]",
              )}
            >
              {done ? <Icon name="check" /> : i + 1}
            </span>
            <span>
              <span className={cn("block text-[10px] leading-4 font-semibold text-ink-400 ", done && "text-success-700", active && "text-info-700")}>
                {active ? "Active step" : done ? "Completed" : `Step ${i + 1}`}
              </span>
              <span className={cn("block text-xs leading-4 whitespace-nowrap text-ink-600", done && "font-medium text-ink-800", active && "font-semibold text-ink-900")}>
                {s.label}
              </span>
            </span>
          </>
        );
        return (
          <li
            key={s.slug}
            aria-current={active ? "step" : undefined}
            className={cn(
              "flex flex-none items-center gap-3",
              i < WORKSPACE_STEPS.length - 1 &&
                "flex-1 basis-auto after:mx-4 after:h-0.5 after:min-w-8 after:flex-1 after:rounded-full after:bg-line-200 after:content-['']",
              done && "after:bg-success-600",
            )}
          >
            {done ? (
              <Link href={stepHref(id, s.slug)} className="flex items-center gap-3 hover:underline">{body}</Link>
            ) : (
              body
            )}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Workspace-phase screen: breadcrumb, project card with 5-step progress, then the step body
 * and a footer with Previous / Next. `children` sits inside the form (id = `${slug}-form`).
 */
export function WorkspacePage({ id, slug, children }: { id: string; slug: string; children: React.ReactNode }) {
  const router = useRouter();
  const forecast = getForecast(id);
  const name = forecast ? `${forecast.product} _ ${forecast.molecule} _ ${forecast.indication} Forecast` : "New forecast";
  const i = FORECAST_STEPS.findIndex((s) => s.slug === slug);
  const prev = FORECAST_STEPS[i - 1];
  const next = FORECAST_STEPS[i + 1];
  const formId = `${slug}-form`;
  return (
    <FlowFrame>
      <Breadcrumb trail={["Forecast Setup", FORECAST_STEPS[i].label]} />
      <div className="flex min-w-0 flex-col gap-6">
        <section aria-label="Forecast progress" className="rounded-fx-xl border border-line-200 bg-white shadow-fx-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-200 px-5 py-4">
            <div className="flex min-w-0 flex-wrap items-center gap-4">
              <span className="flex size-12 flex-none items-center justify-center rounded-fx-lg border border-brand-border bg-brand-25">
                <Icon name="flask" />
              </span>
              <h1 className="text-base leading-6 font-bold tracking-[-0.025em] text-ink-900">{name}</h1>
              <Tag>{CYCLE.name}</Tag>
            </div>
            <div className="flex items-center gap-3">
              <Badge tone="success" dot lg>In Progress</Badge>
              <Tag plain>{forecast?.status ?? "Draft"}</Tag>
            </div>
          </div>
          <ProgressStrip id={id} slug={slug} />
        </section>
        <form
          id={formId}
          className="flex min-w-0 flex-1 flex-col gap-6"
          onSubmit={(e) => {
            e.preventDefault();
            router.push(next ? stepHref(id, next.slug) : `/forecast/${id}/outputs`);
          }}
        >
          {children}
        </form>
      </div>
      <ActionBar>
        {prev && prev.phase === "workspace" ? (
          <Link href={stepHref(id, prev.slug)} className={buttonClass("prev")}>
            <Icon name="arrow-left" /> Previous: {prev.label}
          </Link>
        ) : (
          <Link href={stepHref(id, "market-channel")} className={buttonClass("prev")}>
            <Icon name="arrow-left" /> Back to Forecast Setup
          </Link>
        )}
        <Button variant="secondary" type="reset" form={formId}>Clear</Button>
        <Button type="submit" form={formId}>
          {next ? `Next Step: ${next.label}` : "Save & View Outputs"} <Icon name="arrow-right" />
        </Button>
      </ActionBar>
    </FlowFrame>
  );
}
