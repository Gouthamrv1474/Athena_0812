"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import styles from "./review-workspace.module.css";
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown, ClipboardCheck, Clock3, LockKeyhole, Search, Send, ShieldCheck } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Section, Field, inputClass } from "@/components/forecast/section";
import { InputTableReview } from "./input-table-review";
import { ScopeReview, StructuralReview } from "./scope-review";
import { EventCard } from "./event-review";
import { AuditTrail } from "./audit-trail";
import { cn } from "@/lib/utils";
import { formatTimestamp } from "@/lib/display";
import { setReviewIdentity, useReviewIdentity } from "@/lib/review-identity";
import {
  REVIEW_FORECASTS, REVIEW_GROUP_DESCRIPTIONS, REVIEW_MODULES, REVIEW_USERS, initialReviewVersions,
  recordReviewDecision, addReviewContribution, submitReviewVersion,
  decideReviewVersion, migrateReviewVersion, reviewVersionStatus,
  latestVersionActivity, versionScope, versionLabels, derivedFromVersion, activitySummary, EVENT_META, assumptionEvents, type ReviewVersion, type ReviewUser,
} from "@/lib/review-data";

// Prototype storage: this browser only. A new key keeps earlier example data untouched.
const STORAGE_KEY = "athena-review-forecast-scope-v2";
const INITIAL_VERSIONS = initialReviewVersions();
const INITIAL = JSON.stringify(INITIAL_VERSIONS);
const serverSnapshot = () => INITIAL;
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("athena-review", callback);
  return () => { window.removeEventListener("storage", callback); window.removeEventListener("athena-review", callback); };
}
function snapshot() { try { return localStorage.getItem(STORAGE_KEY) ?? INITIAL; } catch { return INITIAL; } }
function parseVersions(raw: string): ReviewVersion[] {
  try {
    const versions = JSON.parse(raw) as ReviewVersion[];
    if (Array.isArray(versions) && versions.length && versions.every((version) =>
      typeof version.id === "string" && typeof version.forecastId === "string" && Number.isInteger(version.number) &&
      Array.isArray(version.changes) && version.decisions && Array.isArray(version.contributions))) return versions.map(migrateReviewVersion);
  } catch { /* Malformed browser storage falls back to illustrative data. */ }
  return initialReviewVersions();
}
function Pill({ children, good = false }: { children: React.ReactNode; good?: boolean }) {
  return <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap", good ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-[var(--review-line)] bg-[var(--review-pale)] text-[var(--review-blue)]")}>{children}</span>;
}
function reviewDate(value: string) {
  return formatTimestamp(value);
}

function VersionStatus({ version, label, baseCase }: { version: ReviewVersion; label: string; baseCase: boolean }) {
  const approved = version.ownerDecision?.status === "Approved";
  const rejected = version.ownerDecision?.status === "Rejected";
  const title = approved ? "Approved by the Forecast Approver"
    : rejected ? "Rejected by the Forecast Approver"
    : version.submitted ? "Submitted: awaiting Approver approval"
    : baseCase ? "Base case: original forecast"
    : "Team working version: not submitted for Approver approval";
  const detail = version.ownerDecision
    ? `${version.ownerDecision.by} recorded this decision on ${reviewDate(version.ownerDecision.at)}.${rejected ? " Start a new iteration in the Forecast to address the feedback." : " Approval creates the next approved forecast version; publication is a separate step."}`
    : version.submitted ? `Submitted by ${version.submitted.by} on ${reviewDate(version.submitted.at)}. The Forecast Approver can now review and decide.`
    : baseCase ? "This is the loaded starting forecast. Edit its scope and input model in the Forecast; each edit then appears here."
    : "The team is still working on this version. Any team member can submit it once the team is aligned.";
  const eyebrow = approved ? "Approved" : rejected ? "Rejected" : version.submitted ? "Submitted" : baseCase ? "Base version" : "Working version";
  const tone = approved ? { box: "border-emerald-200 border-t-emerald-600 bg-emerald-50", text: "text-emerald-800" }
    : rejected ? { box: "border-red-200 border-t-red-600 bg-red-50", text: "text-red-800" }
    : version.submitted ? { box: "border-[var(--review-line)] border-t-[var(--review-blue)] bg-[var(--review-pale)]", text: "text-[var(--review-blue)]" }
    : baseCase ? { box: "border-border border-t-[var(--review-blue)] bg-card", text: "text-[var(--review-blue)]" }
    : { box: "border-[var(--review-warm-line)] border-t-[var(--review-mustard)] bg-[var(--review-warm)]", text: "text-amber-800" };
  // Same frame, padding and rows as the title card beside it: small top line, eyebrow, heading, description.
  return <section aria-label="Selected version status" role="status" className={cn("h-full rounded-xl border border-t-4 p-6", tone.box)}>
    <p className="flex items-center gap-2 text-xs text-muted-foreground">{version.submitted && !version.ownerDecision ? <Clock3 aria-hidden="true" className="size-4" /> : <ClipboardCheck aria-hidden="true" className="size-4" />}Selected working version · Version {label}</p>
    <p className={cn("mt-4 text-sm font-medium", tone.text)}>{eyebrow}</p>
    <h2 className="mt-1 text-2xl font-bold leading-tight text-[var(--review-ink)]">{title}</h2>
    <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
  </section>;
}

type Props = { initialForecastId?: string; initialVersion?: string };
export function ReviewerWorkspace({ initialForecastId, initialVersion }: Props) {
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const versions = parseVersions(raw);
  const [forecastId, setForecastId] = useState<string | null>(initialForecastId ?? null);
  const [versionId, setVersionId] = useState<string | null>(initialVersion ?? null);
  const identity = useReviewIdentity();
  const userId = identity.actorId;
  const [query, setQuery] = useState("");
  const market = "All markets"; // Review always covers every market in the forecast.
  const [changedOnly, setChangedOnly] = useState(true);
  // "Expand all" / "Collapse all": a new signal remounts the sections and parameters with the chosen state.
  const [expand, setExpand] = useState({ open: false, n: 0 });
  const [activeSection, setActiveSection] = useState("review-scope");
  const [view, setView] = useState<"changes" | "activity">("changes");
  const [rejecting, setRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const forecast = REVIEW_FORECASTS.find((item) => item.id === forecastId);
  const forecastVersions = versions.filter((item) => item.forecastId === forecastId).sort((a, b) => b.number - a.number);
  const version = versionId ? forecastVersions.find((item) => item.id === versionId || `v${item.number}` === versionId) : forecastVersions[0];
  const isApprover = userId === "owner";
  const user: ReviewUser = isApprover ? { id: `owner:${forecastId}`, name: forecast?.owner ?? "Forecast Approver", specialty: "Global Forecast Approver", stage: "owner" } : REVIEW_USERS.find((item) => item.id === userId) ?? REVIEW_USERS[0];
  useEffect(() => {
    // Highlights the section being read in the sticky bar. Only the observer callback sets state.
    const ids = ["review-scope", "review-structure", "review-inputs", "review-approval"];
    const targets = ids.map((id) => document.getElementById(id)).filter((element): element is HTMLElement => !!element);
    if (view !== "changes" || !targets.length) return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (visible) setActiveSection(visible.target.id);
    }, { rootMargin: "-170px 0px -55% 0px" });
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [view, version?.id]);
  useEffect(() => {
    setReviewIdentity({ actorId: isApprover ? "owner" : user.id, name: user.name, title: user.specialty, role: isApprover ? "Forecast Approver" : "Reviewer" });
  }, [isApprover, user.id, user.name, user.specialty]);
  const historical = !!version && version.id !== forecastVersions[0]?.id;
  const labels = versionLabels(forecastVersions);
  const labelOf = (item: ReviewVersion) => labels[item.id] ?? String(item.number);
  const parent = version ? derivedFromVersion(version, forecastVersions) : undefined;
  const baseVersion = forecastVersions.find((item) => item.number === Math.min(...forecastVersions.map((entry) => entry.number)));
  const baseCase = version?.number === 1 && !version.changes.length && !version.structural.length;
  const teamLocked = isApprover || historical || !!version?.submitted || !!version?.ownerDecision || baseCase;
  const submissionLocked = isApprover || !!version?.submitted || !!version?.ownerDecision || baseCase;
  const canDecide = isApprover && !!version?.submitted && !version?.ownerDecision;
  const hasChanges = !!version && (version.changes.length > 0 || version.structural.length > 0);
  const submissionReason = baseCase ? "Edit the forecast in the Forecast input flow before submitting."
    : !hasChanges ? "There are no changes to submit."
    : historical ? "You can submit this saved version as it is. Its assumptions remain unchanged; newer versions stay available."
    : "Team members can keep editing until the update deadline. Once the team is aligned, any member can submit; submission freezes this version for Approver review.";
  const scope = version ? versionScope(version.forecastId, version) : undefined;
  const newMarkets = version?.structural.filter((item) => item.kind === "market-added" || item.kind === "market-promoted").flatMap((item) => item.market ? [item.market] : []) ?? [];

  function persist(next: ReviewVersion[], message: string) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); window.dispatchEvent(new Event("athena-review")); setError(""); setNotice(message); return true; }
    catch { setError("The version could not be saved. Allow browser storage and try again."); return false; }
  }
  function update(action: (current: ReviewVersion, actor: ReviewUser, at: string) => ReviewVersion, message: string) {
    if (!version) return false;
    try {
      const latest = parseVersions(snapshot());
      const current = latest.find((item) => item.id === version.id);
      if (!current) throw new Error("This version is unavailable. Reopen the forecast.");
      if (!isApprover && action !== submitReviewVersion && current.id !== latest.filter((item) => item.forecastId === current.forecastId).sort((a, b) => b.number - a.number)[0].id) throw new Error("This earlier version is preserved. Continue edits in the Forecast; this version can still be submitted unchanged.");
      const updated = action(current, user, new Date().toISOString());
      return persist(latest.map((item) => item.id === updated.id ? updated : item), message);
    } catch (issue) { setError(issue instanceof Error ? issue.message : "Unable to save the review."); return false; }
  }
  function clearSelection() { setQuery(""); setChangedOnly(true); setNotice(""); setError(""); setRejecting(false); }
  function openForecast(id: string) { setForecastId(id); setVersionId(null); clearSelection(); }
  const queue = REVIEW_FORECASTS.filter((item) => `${item.product} ${item.scope.markets.map((entry) => entry.country).join(" ")}`.toLowerCase().includes(query.toLowerCase()));
  const needle = query.trim().toLowerCase();
  const tableMatches = (change: ReviewVersion["assumptions"][number]) => {
    const events = assumptionEvents(version?.audit ?? [], change.id);
    if (changedOnly && !events.length) return false;
    if (market !== "All markets" && !change.countries.some((item) => item.country === market)) return false;
    return !needle || `${change.label} ${change.group} ${events.map((event) => event.by).join(" ")}`.toLowerCase().includes(needle);
  };
  const changedParameters = version ? version.assumptions.filter((item) => assumptionEvents(version.audit, item.id).length).length : 0;
  const totalEdits = version ? activitySummary(version).inputs : 0;
  const people = version ? new Set(version.audit.filter((entry) => entry.kind === "assumption").map((entry) => entry.by)).size : 0;
  const handlers = version ? {
    submitted: !!version.submitted, locked: teamLocked, canDecide, decisions: version.decisions, contributions: version.contributions,
    onDecision: (id: string, status: "Accepted" | "Sent back", reason: string) => update((current, actor, at) => recordReviewDecision(current, id, status, reason, actor, at), "Approver decision recorded."),
    onPartDecision: (id: string, partKey: string, status: "Accepted" | "Sent back", reason: string) => update((current, actor, at) => recordReviewDecision(current, id, status, reason, actor, at, partKey), "Approver decision recorded."),
    onContribute: (id: string, reason: string) => update((current, actor, at) => addReviewContribution(current, id, reason, actor, at), `Note recorded in Version ${labelOf(version)}.`),
  } : undefined;
  const decidable = version ? [...version.changes, ...version.structural] : [];
  const approvedCount = decidable.filter((item) => version?.decisions[item.id]?.status === "Accepted").length;

  return <div className={cn(styles.workspace, "mx-auto max-w-7xl space-y-6")}>
    <div className={cn("grid gap-4", forecast && version && "lg:grid-cols-2 lg:items-stretch")}>
    <div className={styles.heading}>
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground"><Link href="/" className="hover:text-[var(--review-blue)]">Dashboard</Link><ChevronRight className="size-3" /><button onClick={() => { setForecastId(null); clearSelection(); }} className={forecast ? "hover:text-[var(--review-blue)]" : "text-foreground"}>Review</button>{forecast && <><ChevronRight className="size-3" /><span className="text-foreground">{forecast.product}</span></>}</nav>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-medium text-[var(--review-blue)]">{isApprover ? "Forecast Approver review" : "Team review of an update in progress"}</p><h1 className="mt-1 text-2xl font-bold text-[var(--review-ink)]">{forecast?.product ?? "Forecast review"}</h1><p className="mt-1 max-w-3xl text-sm text-muted-foreground">{forecast ? "What changed in this version and who changed it, when and why. The most recent edit is the current working value; earlier edits stay in the history." : "Open a forecast to see how it has changed during the current update."}</p></div>
      </div>
    </div>
    {forecast && version && <VersionStatus version={version} label={labelOf(version)} baseCase={!!baseCase} />}
    </div>
    {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
    {forecastId && !forecast && <p role="status" className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">No review dataset is connected for this forecast. Select an available product below.</p>}
    {forecast && versionId && !version && <p role="alert" className="rounded-lg border border-[var(--review-line)] bg-[var(--review-pale)] p-4 text-sm text-[var(--review-ink)]">The requested version is not available for {forecast.product}. <button className="font-medium underline" onClick={() => setVersionId(null)}>Open the latest saved version</button>.</p>}

    {!forecast || !version || !scope || !handlers ? <Section title="Forecasts available for review" description="Select a forecast to load its scope, input tables and saved versions." action={<ClipboardCheck className="size-5 text-[var(--review-blue)]" />}>
      <SearchInput value={query} onChange={setQuery} placeholder="Search products or markets" />
      <Table><TableHeader><TableRow><TableHead>Product / scenario</TableHead><TableHead>Markets</TableHead><TableHead>Saved versions</TableHead><TableHead>Latest version status</TableHead><TableHead>Update deadline</TableHead><TableHead><span className="sr-only">Open review</span></TableHead></TableRow></TableHeader><TableBody>{queue.map((item) => {
        const saved = versions.filter((entry) => entry.forecastId === item.id).sort((a, b) => b.number - a.number);
        const current = saved[0];
        return <TableRow key={item.id} className="cursor-pointer" onClick={() => openForecast(item.id)}><TableCell><button onClick={() => openForecast(item.id)} className="font-medium text-[var(--review-ink)] hover:underline">{item.product}</button><p className="mt-1 text-xs text-muted-foreground">{item.scenario}</p></TableCell><TableCell>{item.scope.markets.filter((entry) => entry.type === "Primary").map((entry) => entry.country).join(", ")}</TableCell><TableCell><p>{saved.length} versions</p><p className="text-xs text-muted-foreground">Base case and retained iterations</p></TableCell><TableCell><Pill good={current.ownerDecision?.status === "Approved"}>{reviewVersionStatus(current)}</Pill></TableCell><TableCell className="text-xs">{item.due}</TableCell><TableCell><Button variant="ghost" size="icon" aria-label={`Open review for ${item.product}`} onClick={() => openForecast(item.id)}><ArrowRight /></Button></TableCell></TableRow>;
      })}</TableBody></Table>
      {!queue.length && <p className="py-8 text-center text-sm text-muted-foreground">No forecasts match your search.</p>}
    </Section> : <>
      <div className="flex flex-wrap items-center justify-between gap-3"><button onClick={() => { setForecastId(null); clearSelection(); }} className="inline-flex items-center gap-2 text-sm font-medium text-[var(--review-blue)] hover:text-[var(--review-ink)]"><ArrowLeft className="size-4" /> All forecasts</button><Link href={`/forecast/${forecast.id}/configuration`} className={buttonVariants({ variant: "outline" })}>Open Forecast <ArrowRight className="size-4" /></Link></div>
      <Section title="Loaded forecast & version">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Selected version"><select className={inputClass} value={version.id} onChange={(event) => { setVersionId(event.target.value); clearSelection(); }}>{forecastVersions.map((item) => <option key={item.id} value={item.id}>{item.number === baseVersion?.number ? `Version ${labelOf(item)} · Base case` : `Version ${labelOf(item)}`}{item.number !== 1 && item.label && !item.label.startsWith("Team iteration") && item.label !== forecast.scenario ? ` · ${item.label}` : ""}</option>)}</select></Field>
          <Field label="Demo view / person"><select className={inputClass} value={userId} onChange={(event) => { const selected = REVIEW_USERS.find((item) => item.id === event.target.value); setReviewIdentity(selected ? { actorId: selected.id, name: selected.name, title: selected.specialty, role: "Reviewer" } : { actorId: "owner", name: forecast.owner, title: "Global Forecast Approver", role: "Forecast Approver" }); setRejecting(false); }}>{REVIEW_USERS.map((item) => <option key={item.id} value={item.id}>{item.name} · Team/Reviewer</option>)}<option value="owner">{forecast.owner} · Approver</option></select></Field>
        </div>
        <p className="text-sm text-muted-foreground">Latest activity: {latestVersionActivity(version).by}, {reviewDate(latestVersionActivity(version).at)}. Illustrative example data, stored in this browser only.</p>
        {(historical || version.submitted || baseCase) && <p className="flex items-start gap-2 rounded-lg bg-[var(--review-pale)] p-3 text-sm text-[var(--review-ink)]"><LockKeyhole className="mt-0.5 size-4 shrink-0" />{baseCase ? "The loaded Base case has no edits. Continue changes in the Forecast." : version.ownerDecision ? "The Approver decision is recorded on this preserved version. Further edits belong in a new iteration." : version.submitted ? "This submitted version is preserved while the Approver reviews it. Further team edits belong in a new iteration." : "This saved iteration can be submitted unchanged. Edit the forecast to continue in a new iteration."}</p>}
      </Section>

      <div role="tablist" aria-label="Review views" className="flex gap-1 border-b">
        {([["changes", "Review changes"], ["activity", `Activity log (${activitySummary(version).total})`]] as const).map(([id, label]) => <button key={id} role="tab" id={`tab-${id}`} aria-selected={view === id} aria-controls={`panel-${id}`} onClick={() => setView(id)}
          className={cn("-mb-px border-b-2 px-4 py-2.5 text-base font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--review-blue)]", view === id ? "border-[var(--review-blue)] text-[var(--review-ink)]" : "border-transparent text-muted-foreground hover:text-[var(--review-ink)]")}>{label}</button>)}
      </div>

      {view === "changes" ? <div role="tabpanel" id="panel-changes" aria-labelledby="tab-changes" className="space-y-6">
      <nav aria-label="Sections of this review" className="sticky top-20 z-10 -mx-1 flex flex-wrap items-center gap-2 rounded-xl border bg-card/95 p-2 shadow-sm backdrop-blur">
        <ol className="flex flex-1 flex-wrap items-center gap-1.5">{([["review-scope", "Scope", ""], ["review-structure", "Structural changes", String(version.structural.length)], ["review-inputs", "Changed parameters", String(changedParameters)], ["review-approval", "Submit / approve", ""]] as const).map(([id, label, count], index) => <li key={id}>
          <a href={`#${id}`} aria-current={activeSection === id ? "true" : undefined} onClick={(event) => { event.preventDefault(); setActiveSection(id); document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
            className={cn("inline-flex min-h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors", activeSection === id ? "bg-[var(--review-blue)] text-white" : "text-[var(--review-blue)] hover:bg-[var(--review-pale)]")}>
            <span aria-hidden="true" className={cn("flex size-5 items-center justify-center rounded-full text-xs font-bold", activeSection === id ? "bg-white/25 text-white" : "bg-[var(--review-pale)] text-[var(--review-blue)]")}>{index + 1}</span>{label}
            {count && <span className={cn("rounded-full px-1.5 text-xs", activeSection === id ? "bg-white/25" : "bg-muted text-muted-foreground")}>{count}</span>}
          </a></li>)}</ol>
        <span className="flex gap-1.5">
          <Button variant="outline" onClick={() => setExpand({ open: true, n: expand.n + 1 })}><ChevronsUpDown aria-hidden="true" /> Expand all</Button>
          <Button variant="outline" onClick={() => setExpand({ open: false, n: expand.n + 1 })}><ChevronsDownUp aria-hidden="true" /> Collapse all</Button>
        </span>
      </nav>

      <div id="review-scope" className="scroll-mt-44"><ScopeReview scope={scope} lineage={{ label: labelOf(version), parentLabel: parent ? labelOf(parent) : undefined, baseLabel: baseVersion ? labelOf(baseVersion) : "1",
        status: version.ownerDecision?.status === "Approved" ? "Approved by the Forecast Approver; it is the approved version." : version.submitted ? "Submitted and awaiting the Forecast Approver." : "A working version: it stays numbered under its predecessor until the Approver approves it, then becomes the next whole version." }} /></div>

      <div id="review-structure" className="scroll-mt-44"><StructuralReview expand={expand} version={version} scope={scope} loadedMarkets={forecast.scope.markets} baseModel={forecast.baseModel} parentLabel={parent ? labelOf(parent) : undefined} market={market} handlers={handlers} /></div>

      <div id="review-inputs" className="scroll-mt-44 space-y-5">
        <Section title="Changed parameters" description={`Everything that changed since ${parent ? `Version ${labelOf(parent)}` : "the loaded forecast"}, grouped as in the Forecast. Open a parameter to see its values by market and period, and every edit in order.`}>
          <ul className="flex flex-wrap gap-2">{[[changedParameters, changedParameters === 1 ? "parameter changed" : "parameters changed"], [totalEdits, totalEdits === 1 ? "edit" : "edits"], [people, people === 1 ? "person" : "people"]].map(([count, label]) => <li key={label} className="rounded-full border bg-card px-3 py-1 text-sm"><span className="font-bold text-[var(--review-ink)]">{count}</span> <span className="text-muted-foreground">{label}</span></li>)}</ul>
        </Section>
        <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3">
          <SearchInput value={query} onChange={setQuery} placeholder="Find a parameter, section or team member" />
          <button role="switch" aria-checked={changedOnly} onClick={() => setChangedOnly(!changedOnly)} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-medium hover:bg-muted">
            <span className={cn("relative h-6 w-11 rounded-full transition-colors", changedOnly ? "bg-[var(--review-teal)]" : "bg-muted-foreground/40")}><span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", changedOnly ? "left-[22px]" : "left-0.5")} /></span>
            Changed parameters only
          </button>
        </div>
        {REVIEW_MODULES.map((module, stepIndex) => {
          const groupsShown = module.groups.map((group) => ({ group, tables: version.assumptions.filter((item) => item.group === group && tableMatches(item)) })).filter((item) => item.tables.length);
          if (!groupsShown.length) return null;
          const changedInStep = version.assumptions.filter((item) => module.groups.includes(item.group) && assumptionEvents(version.audit, item.id).length).length;
          return <section key={module.slug} aria-labelledby={`module-${module.slug}`} className="space-y-3">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--review-ink)] text-base font-bold text-white">{stepIndex + 1}</span>
              <div><p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Forecast step {stepIndex + 1} of {REVIEW_MODULES.length}</p><h3 id={`module-${module.slug}`} className="text-lg font-bold leading-tight text-[var(--review-ink)]">{module.label}</h3></div>
              <span className="ml-auto rounded-full bg-[var(--review-teal-soft)] px-3 py-1 text-sm font-medium text-[var(--review-teal)]">{changedInStep} changed</span>
            </div>
            <div className="overflow-hidden rounded-xl border bg-card shadow-sm">{groupsShown.map(({ group, tables }) => {
              const isEvents = group === "Market events";
              // Year and volume impact of one event are shown together as one event.
              const eventKey = (changeId: string) => /^event-(.+)-(?:year|impact)$/.exec(changeId)?.[1];
              const eventKeys = [...new Set(tables.map((item) => eventKey(item.id)).filter((key): key is string => !!key))];
              const allEventKeys = [...new Set(version.assumptions.filter((item) => item.group === group).map((item) => eventKey(item.id)).filter((key): key is string => !!key))];
              const eventChanged = (key: string) => version.assumptions.some((item) => eventKey(item.id) === key && assumptionEvents(version.audit, item.id).length > 0);
              const edited = isEvents ? eventKeys.filter(eventChanged).length : tables.filter((item) => assumptionEvents(version.audit, item.id).length).length;
              const total = isEvents ? allEventKeys.length : version.assumptions.filter((item) => item.group === group).length;
              // Everything starts collapsed; a search opens the sections it matches.
              const groupOpen = expand.n > 0 ? expand.open : !!needle;
              return <details key={`${version.id}:${group}:${expand.n}`} open={groupOpen || undefined} className="group/module border-b last:border-b-0">
                <summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 bg-[var(--review-pale)] px-4 py-3 hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--review-blue)] [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0 flex-1"><span className="block text-base font-bold text-[var(--review-ink)]">{group}</span><span className="block text-sm text-muted-foreground">{REVIEW_GROUP_DESCRIPTIONS[group]}</span></span>
                  <span className="hidden w-40 shrink-0 sm:block"><span className="block text-right text-sm font-medium text-[var(--review-teal)]">{edited} of {total} {isEvents ? (total === 1 ? "event" : "events") : (total === 1 ? "parameter" : "parameters")} changed</span><span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-white"><span className="block h-full rounded-full bg-[var(--review-teal)]" style={{ width: `${total ? (edited / total) * 100 : 0}%` }} /></span></span>
                  <ChevronDown aria-hidden="true" className="size-5 shrink-0 text-[var(--review-blue)] transition-transform group-open/module:rotate-180" />
                </summary>
                <div className={isEvents ? "space-y-3 border-t bg-muted/30 p-3" : "divide-y border-t"}>{isEvents ? eventKeys.map((key) => {
                  const pair = version.assumptions.filter((item) => eventKey(item.id) === key);
                  const year = pair.find((item) => item.id.endsWith("-year"));
                  const impact = pair.find((item) => item.id.endsWith("-impact"));
                  if (!year || !impact) return null;
                  const isNewEvent = version.structural.some((item) => item.kind === "event-added" && item.parameterIds?.includes(year.id));
                  return <EventCard key={`${version.id}:${key}:${expand.n}`} name={EVENT_META[key]?.name ?? year.label.split(" · ")[0]} type={EVENT_META[key]?.type} index={allEventKeys.indexOf(key) + 1} total={allEventKeys.length} year={year} impact={impact} audit={version.audit} isNew={isNewEvent} defaultOpen={expand.n > 0 && expand.open} forceOpen={!!needle}
                    render={(change) => <InputTableReview bare change={change} group={group} audit={version.audit} newMarkets={newMarkets} market={market} submitted={!!version.submitted}
                      decision={version.decisions[change.id]} decisions={version.decisions} contributions={version.contributions.filter((item) => item.assumptionId === change.id)} locked={teamLocked} canDecide={canDecide}
                      onDecision={(status, reason) => handlers.onDecision(change.id, status, reason)} onPartDecision={(partKey, status, reason) => handlers.onPartDecision(change.id, partKey, status, reason)} onContribute={(reason) => handlers.onContribute(change.id, reason)} />} />;
                }) : tables.map((change) => <InputTableReview key={`${version.id}:${change.id}:${expand.n}`} change={change} group={group} audit={version.audit} newMarkets={newMarkets} market={market} forceOpen={!!needle} defaultOpen={expand.n > 0 && expand.open} submitted={!!version.submitted}
                  decision={version.decisions[change.id]} decisions={version.decisions} contributions={version.contributions.filter((item) => item.assumptionId === change.id)} locked={teamLocked} canDecide={canDecide}
                  onDecision={(status, reason) => handlers.onDecision(change.id, status, reason)} onPartDecision={(partKey, status, reason) => handlers.onPartDecision(change.id, partKey, status, reason)} onContribute={(reason) => handlers.onContribute(change.id, reason)} />)}</div>
              </details>;
            })}</div>
          </section>;
        })}
        {!REVIEW_MODULES.some((module) => version.assumptions.some((item) => module.groups.includes(item.group) && tableMatches(item))) && <p className="rounded-xl border bg-card py-10 text-center text-sm text-muted-foreground">{changedOnly ? "No parameters changed in this version. Switch off “Changed parameters only” to see them all." : "No parameters match your search."}</p>}
      </div>

      </div> : <div role="tabpanel" id="panel-activity" aria-labelledby="tab-activity"><AuditTrail key={`${version.id}:${market}`} version={version} country={market} /></div>}

      <div id="review-approval" className="scroll-mt-44"><Section title={isApprover ? "Approver approval" : "Submit for approval"} description={isApprover ? "Review the team's changes, then record your decision. Approval creates the next approved forecast version." : "Once the team is internally aligned, any team member can submit this version to the Global Forecast Approver."}>
        {version.ownerDecision ? <div className="rounded-lg border bg-muted/50 p-4"><p className="font-medium">Version {labelOf(version)} {version.ownerDecision.status.toLowerCase()} by {version.ownerDecision.by}</p><p className="mt-1 text-xs text-muted-foreground">{reviewDate(version.ownerDecision.at)}</p>{version.ownerDecision.reason && <p className="mt-2 text-sm">{version.ownerDecision.reason}</p>}<p className="mt-2 text-xs text-muted-foreground">{version.ownerDecision.status === "Rejected" ? "The team can start a new iteration from this version and address the feedback." : "Approval is recorded. Finalization, publication and SANITY delivery belong to the Approver's publishing workflow."}</p></div> : isApprover ? <>
          {!version.submitted ? <p className="text-sm text-muted-foreground">The team has not submitted this version yet. You can inspect its changes; approval becomes available after submission.</p> : <>
            <p className="text-sm text-muted-foreground">Submitted by {version.submitted.by} · {reviewDate(version.submitted.at)}. {approvedCount} of {decidable.length} changes approved (input tables and structural changes).</p>
            <div className="flex flex-wrap gap-2"><a href="#review-inputs" className={buttonVariants({ variant: "outline" })}>Review individual changes</a><Button disabled={approvedCount !== decidable.length} onClick={() => update((current, actor, at) => decideReviewVersion(current, "Approved", "", actor, at), `Version ${labelOf(version)} approved by the Approver.`)}><Check /> Approve version</Button><Button variant="destructive" onClick={() => { setRejecting(!rejecting); setRejectionReason(""); }}>Reject version</Button></div>
            {rejecting && <form className="space-y-3 rounded-lg border p-4" onSubmit={(event) => { event.preventDefault(); if (update((current, actor, at) => decideReviewVersion(current, "Rejected", rejectionReason, actor, at), "Approver rejection and rationale recorded.")) setRejecting(false); }}><label htmlFor="version-rejection" className="block text-sm font-medium">Reason for rejecting this version</label><textarea autoFocus required maxLength={1000} id="version-rejection" rows={3} className="w-full rounded-lg border bg-card p-3 text-sm" value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} /><Button type="submit" variant="destructive" disabled={!rejectionReason.trim()}>Record rejection</Button></form>}
          </>}
        </> : version.submitted ? <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted-foreground">Version {labelOf(version)} submitted by {version.submitted.by} on {reviewDate(version.submitted.at)}. Awaiting the Forecast Approver&apos;s decision.</p><Button disabled variant="outline"><Check /> Submitted for approval</Button></div> : <div className="flex flex-wrap items-center justify-between gap-3"><p id="review-submission-reason" className="max-w-xl text-sm text-muted-foreground">{submissionReason}</p><Button aria-describedby="review-submission-reason" disabled={submissionLocked || !hasChanges} onClick={() => update(submitReviewVersion, `Version ${labelOf(version)} submitted to ${forecast.owner} for approval.`)}><Send /> Submit for approval</Button></div>}
      </Section></div>
    </>}
    <div className="flex items-start gap-3 rounded-xl border border-[var(--review-line)] bg-[var(--review-pale)] p-4"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-[var(--review-blue)]" /><div><p className="text-sm font-semibold text-[var(--review-ink)]">Review is the team&apos;s working history; Scenario Comparison is for approved versions</p><p className="mt-1 text-sm leading-[1.3] text-muted-foreground">Review shows how the forecast evolved inside the team: every edit in sequence, with the latest as the working value. Once the Approver approves, the result becomes a new approved version, and Scenario Comparison compares approved versions. Approval does not publish or send a version to SANITY.</p></div></div>
  </div>;
}
function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return <div className="relative w-full sm:max-w-80"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input aria-label={placeholder} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className={cn(inputClass, "pl-9")} /></div>;
}
