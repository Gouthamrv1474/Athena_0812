"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

import { getForecast } from "@/lib/forecast-data";
import { FORECAST_STEPS, SETUP_STEPS, WORKSPACE_STEPS, nextStep, resultHref, stepHref, type ForecastStep } from "@/lib/steps";
import { recordFlowMark } from "@/lib/owner-submission";
import { SETUP_ROLES, toSetupRole } from "@/lib/forecast-rules";
import { CountryTabs, useActiveCountry, useScenario } from "./country-tabs";
import { ReadOnlyContext, Badge, Button, Card, Icon, RequiredPill, Tag, buttonClass } from "./ui";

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
export function ActionBar({ children, note }: { children: React.ReactNode; note?: string }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-5 mt-6 flex flex-col gap-4 border-t border-line-200 bg-white/90 px-5 py-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between lg:-mx-8 lg:px-8">
      {note ? <p className="text-xs leading-4 text-ink-600">{note}</p> : <Autosave />}
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">{children}</div>
    </div>
  );
}

/** Primary button label per setup step. */
const NEXT_LABEL: Record<string, string> = {
  scope: "Next Step: Market Segmentation and Selling unit details",
  "volume-sku-segmentation": "Next Step: Assign Co-owners",
  "assign-co-owners": "Notify Co-owners & Create Forecast",
};

function SetupStepItems({ id, slug, layout, steps = SETUP_STEPS, hrefFor }: { id: string; slug: string; layout: "side" | "top"; steps?: readonly ForecastStep[]; hrefFor?: (slug: string) => string }) {
  const current = steps.findIndex((s) => s.slug === slug);
  return (
    <>
      {steps.map((s, i) => {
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
        const body = !active ? (
          <Link href={hrefFor ? hrefFor(s.slug) : stepHref(id, s.slug)} className="group flex items-center gap-2.5">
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
              layout === "side" && i < steps.length - 1 && "lg:before:absolute lg:before:inset-y-7 lg:before:start-[13px] lg:before:w-0.5 lg:before:rounded-full lg:before:bg-line-200 lg:before:content-['']",
              layout === "top" && "flex flex-none items-center",
            )}
          >
            {body}
          </li>
        );
      })}
    </>
  );
}

function SetupStepper({ id, slug, steps, hrefFor }: { id: string; slug: string; steps?: readonly ForecastStep[]; hrefFor?: (slug: string) => string }) {
  return (
    <aside aria-labelledby="steps-title" className="flex min-w-0 flex-col gap-5">
      <h2 id="steps-title" className="text-sm leading-5 font-bold tracking-[-0.025em] text-ink-900">
        Forecast Setup Steps
      </h2>
      <ol className="flex gap-6 overflow-x-auto px-1 py-2 lg:flex-col lg:gap-0 lg:overflow-visible lg:py-0 lg:ps-1">
        <SetupStepItems id={id} slug={slug} layout="side" steps={steps} hrefFor={hrefFor} />
      </ol>
    </aside>
  );
}

function SetupStepperTop({ id, slug, steps, hrefFor }: { id: string; slug: string; steps?: readonly ForecastStep[]; hrefFor?: (slug: string) => string }) {
  return (
    <nav aria-labelledby="steps-title" className="mb-6">
      <h2 id="steps-title" className="text-sm leading-5 font-bold tracking-[-0.025em] text-ink-900">
        Forecast Setup Steps
      </h2>
      <ol className="mt-4 flex items-center gap-x-7 gap-y-4 overflow-x-auto pt-3 pb-1">
        <SetupStepItems id={id} slug={slug} layout="top" steps={steps} hrefFor={hrefFor} />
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
  const pathname = usePathname();
  const search = useSearchParams();
  // TODO: the role comes from the signed-in user. Until then it is a ?role= query parameter (owner | co-owner | super-admin), picked below.
  const role = toSetupRole(search.get("role"));
  const from = search.get("from");
  const coOwnerJourney = from === "generate" || from === "continue" || from === "edit" || from === "open";
  const setupSteps = coOwnerJourney ? SETUP_STEPS.filter((step) => step.slug !== "assign-co-owners") : SETUP_STEPS;
  const query = new URLSearchParams();
  query.set("role", role);
  if (from) query.set("from", from);
  const productQuery = search.get("product");
  if (productQuery) query.set("product", productQuery);
  const hrefFor = (nextSlug: string) => `${stepHref(id, nextSlug)}?${query.toString()}`;
  const next = nextStep(slug);
  const formId = `${slug}-form`;
  const finishLabel = from === "edit" ? "Resubmit" : from === "open" ? "Back to inbox" : "Submit for approval";
  const actionLabel = coOwnerJourney && slug === "volume-sku-segmentation" ? finishLabel : NEXT_LABEL[slug];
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
          if (coOwnerJourney && slug === "volume-sku-segmentation") {
            if (from !== "open") {
              const product = search.get("product") ?? getForecast(id)?.product ?? id;
              recordFlowMark("submitted", { id: product, product });
            }
            router.push("/");
            return;
          }
          if (next) router.push(hrefFor(next.slug));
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
        {actionLabel} <Icon name="arrow-right" />
      </Button>
    </ActionBar>
  );
  if (stepper === "top") {
    return (
      <FlowFrame>
        <Breadcrumb trail={["Forecast Setup"]} />
        <SetupStepperTop id={id} slug={slug} steps={setupSteps} hrefFor={hrefFor} />
        {card}
        {actions}
      </FlowFrame>
    );
  }
  return (
    <FlowFrame>
      <div className="flex items-start justify-between gap-4">
        <Breadcrumb trail={["Forecast Setup"]} />
        <label className="flex items-center gap-2 text-xs text-ink-500">
          Viewing as
          <select aria-label="Viewing as" value={role} onChange={(e) => { const nextQuery = new URLSearchParams(search.toString()); nextQuery.set("role", e.target.value); router.replace(`${pathname}?${nextQuery.toString()}`); }} className="h-8 rounded-fx-sm border border-line-200 bg-white px-2 text-xs text-ink-800">
            {SETUP_ROLES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
          </select>
        </label>
      </div>
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="min-w-0 lg:col-span-3">
          <SetupStepper id={id} slug={slug} steps={setupSteps} hrefFor={hrefFor} />
        </div>
        <div className="min-w-0 lg:col-span-9">{card}</div>
      </div>
      {actions}
    </FlowFrame>
  );
}

function ProgressStrip({ steps, slug, href, linkAll }: { steps: readonly ForecastStep[]; slug: string; href: (slug: string) => string; linkAll?: boolean }) {
  const current = steps.findIndex((s) => s.slug === slug);
  const list = React.useRef<HTMLOListElement>(null);
  // Long strips scroll sideways: bring the active step into view (sets scrollLeft only, never scrolls the page).
  React.useEffect(() => {
    const ol = list.current;
    const li = ol?.querySelector<HTMLElement>('[aria-current="step"]');
    if (ol && li) ol.scrollLeft = li.offsetLeft - (ol.clientWidth - li.offsetWidth) / 2;
  }, [slug]);
  return (
    <ol ref={list} className="relative flex items-center overflow-x-auto px-5 py-4">
      {steps.map((s, i) => {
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
              i < steps.length - 1 &&
                "flex-1 basis-auto after:mx-4 after:h-0.5 after:min-w-8 after:flex-1 after:rounded-full after:bg-line-200 after:content-['']",
              done && "after:bg-success-600",
            )}
          >
            {done || (linkAll && !active) ? (
              <Link href={href(s.slug)} className="flex items-center gap-3 hover:underline">{body}</Link>
            ) : (
              body
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Project card with the step progress strip. Shared by the Input workspace and the Results pages so they stay in step. */
export function FlowHeader({ id, steps, slug, href, linkAll, badge }: { id: string; steps?: readonly ForecastStep[]; slug?: string; href?: (slug: string) => string; linkAll?: boolean; badge?: string }) {
  const forecast = getForecast(id);
  const name = forecast ? `${forecast.product} _ ${forecast.molecule} _ ${forecast.indication} Forecast` : "New forecast";
  const region = useActiveCountry();
  const [scenario] = useScenario();
  return (
    <section aria-label="Forecast progress" className="rounded-fx-xl border border-line-200 bg-white shadow-fx-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-200 px-5 py-4">
        <div className="flex min-w-0 flex-wrap items-center gap-4">
          <span className="flex size-12 flex-none items-center justify-center rounded-fx-lg border border-brand-border bg-brand-25">
            <Icon name="flask" />
          </span>
          <div className="min-w-0">
            <h1 className="text-base leading-6 font-bold tracking-[-0.025em] text-ink-900">{name}</h1>
            <p className="mt-1 inline-flex rounded-fx-sm bg-brand-100 px-2.5 py-1 text-sm leading-5 font-bold text-brand-700">{region} {scenario === "Base" ? "Base case" : scenario} assumptions</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge tone="success" dot lg>{badge ?? "In Progress"}</Badge>
          <Tag plain>{forecast?.status ?? "Draft"}</Tag>
        </div>
      </div>
      {steps && slug && href && <ProgressStrip steps={steps} slug={slug} href={href} linkAll={linkAll} />}
    </section>
  );
}

/**
 * Workspace-phase screen: breadcrumb, project card with 5-step progress, then the step body
 * and a footer with Previous / Next. `children` sits inside the form (id = `${slug}-form`).
 */
/** Set by the Results page: step screens then render only their body, disabled, without breadcrumb, header or action bar. */
export { ReadOnlyContext };

export function WorkspacePage({ id, slug, children }: { id: string; slug: string; children: React.ReactNode }) {
  const router = useRouter();
  const readOnly = React.useContext(ReadOnlyContext);
  const i = FORECAST_STEPS.findIndex((s) => s.slug === slug);
  const prev = FORECAST_STEPS[i - 1];
  const next = FORECAST_STEPS[i + 1];
  const formId = `${slug}-form`;
  const country = useActiveCountry();
  if (readOnly) return <fieldset key={country} disabled className="m-0 flex min-w-0 flex-col gap-6 border-0 p-0">{children}</fieldset>;
  return (
    <FlowFrame>
      <div className="flex flex-wrap items-start justify-between gap-x-6">
        <Breadcrumb trail={["Forecast Setup", FORECAST_STEPS[i].label]} />
        <CountryTabs />
      </div>
      <div className="flex min-w-0 flex-col gap-6">
        <FlowHeader id={id} steps={WORKSPACE_STEPS} slug={slug} href={(t) => stepHref(id, t)} />
        <form
          key={country}
          id={formId}
          className="flex min-w-0 flex-1 flex-col gap-6"
          onSubmit={(e) => {
            e.preventDefault();
            router.push(next ? stepHref(id, next.slug) : resultHref(id, WORKSPACE_STEPS[0].slug));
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
          <Link href={stepHref(id, "volume-sku-segmentation")} className={buttonClass("prev")}>
            <Icon name="arrow-left" /> Back to Forecast Setup
          </Link>
        )}
        <Button variant="secondary" type="reset" form={formId}>Clear</Button>
        <Button type="submit" form={formId}>
          {next ? `Next Step: ${next.label}` : "Save & View Results"} <Icon name="arrow-right" />
        </Button>
      </ActionBar>
    </FlowFrame>
  );
}

/** Results screen: all five steps stacked on one page. A top-right dropdown (and the strip) jumps to a step. */
export function ResultsPage({ id, children }: { id: string; children: React.ReactNode }) {
  const [active, setActive] = React.useState(WORKSPACE_STEPS[0].slug as string);
  const jump = (slug: string) => {
    history.replaceState(null, "", `#${slug}`);
    document.getElementById(slug)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return (
    <FlowFrame>
      <div className="sticky top-0 z-20 -mx-5 mb-2 flex items-start justify-between gap-4 bg-white/90 px-5 pt-2 backdrop-blur lg:-mx-8 lg:px-8">
        <Breadcrumb trail={["Forecast Results"]} />
        <CountryTabs />
        <div role="group" aria-label="Jump to step" className="inline-flex rounded-fx-sm bg-surface-hover p-1">
          {WORKSPACE_STEPS.map((s, i) => (
            <button key={s.slug} type="button" aria-pressed={active === s.slug} onClick={() => { setActive(s.slug); jump(s.slug); }} className={cn("rounded-fx-sm px-3 py-1 text-xs font-normal whitespace-nowrap text-ink-500", active === s.slug && "bg-white font-semibold text-ink-900 shadow-fx-xs")}>{i + 1}. {s.label}</button>
          ))}
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-10">
        <FlowHeader id={id} steps={WORKSPACE_STEPS} slug="" href={(t) => resultHref(id, t)} linkAll />
        <ReadOnlyContext.Provider value>{children}</ReadOnlyContext.Provider>
      </div>
      <ActionBar note="Read-only view of your inputs. Change assumptions on the matching Input step.">
        <Link href={stepHref(id, "volume-sku-segmentation")} className={buttonClass("prev")}>
          <Icon name="arrow-left" /> Back to Inputs
        </Link>
        <Link href={`/forecast/${id}/outputs`} className={buttonClass("primary")}>
          View Outputs <Icon name="arrow-right" />
        </Link>
      </ActionBar>
    </FlowFrame>
  );
}
