"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import styles from "./review-workspace.module.css";
import { ArrowLeft, ArrowRight, Check, ChevronRight, ChevronsDownUp, ChevronsUpDown, ClipboardCheck, Clock3, LockKeyhole, Search, Send, ShieldCheck } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Section, Field, inputClass } from "@/components/forecast/section";
import { cn } from "@/lib/utils";
import { formatClock, formatDay, formatTimestamp } from "@/lib/display";
import { APPROVER_ROLE, REVIEWER_ROLE, setReviewIdentity, useReviewIdentity } from "@/lib/review-identity";
import {
  REVIEW_FORECASTS, REVIEW_STEPS, REVIEW_STORAGE_KEY, REVIEW_USERS, baseRowIds, decideItem, decideReviewVersion, decisionItems, derivedFromVersion,
  initialReviewVersions, inactiveEditedTables, isReviewVersion, reviewVersionStatus, submitReviewVersion, tableEdits, versionLabels, versionState, versionTables,
  type ReviewUser, type ReviewVersion,
} from "@/lib/review-model";
import { ScopeSection, StructuralSection } from "./structural-section";
import { getForecast } from "@/lib/forecast-data";
import { InactiveTableHistory, TableReview } from "./table-review";

const INITIAL = JSON.stringify(initialReviewVersions());
const serverSnapshot = () => INITIAL;
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("athena-review", callback);
  return () => { window.removeEventListener("storage", callback); window.removeEventListener("athena-review", callback); };
}
function snapshot() { try { return localStorage.getItem(REVIEW_STORAGE_KEY) ?? INITIAL; } catch { return INITIAL; } }
function parseVersions(raw: string): ReviewVersion[] {
  try { const list = JSON.parse(raw); if (Array.isArray(list) && list.length && list.every(isReviewVersion)) return list; } catch { /* Malformed browser storage falls back to the illustrative data. */ }
  return initialReviewVersions();
}
const Pill = ({ children, good = false }: { children: React.ReactNode; good?: boolean }) => <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap", good ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-[var(--review-line)] bg-[var(--review-pale)] text-[var(--review-blue)]")}>{children}</span>;

function VersionStatus({ version, label }: { version: ReviewVersion; label: string }) {
  const approved = version.ownerDecision?.status === "Approved", rejected = version.ownerDecision?.status === "Rejected", base = version.number === 1;
  const title = approved ? "Approved by the Global head / Approver" : rejected ? "Rejected by the Global head / Approver" : version.submitted ? "Submitted: awaiting Global head / Approver approval" : base ? "Base case: original forecast" : "Team working version: not submitted";
  const detail = version.ownerDecision ? `${version.ownerDecision.by} recorded this decision on ${formatTimestamp(version.ownerDecision.at)}.${rejected ? " The team continues in a new iteration." : " Approval creates the next approved version."}`
    : version.submitted ? `Submitted by ${version.submitted.by} on ${formatTimestamp(version.submitted.at)}. The Global head / Approver can now review and decide.`
    : base ? "This is the forecast as loaded: Setup and Workspace values before any update." : "The team is still working on this version. Any team member can submit it once the team is aligned.";
  const tone = approved ? "border-emerald-200 border-t-emerald-600 bg-emerald-50" : rejected ? "border-red-200 border-t-red-600 bg-red-50" : version.submitted ? "border-[var(--review-line)] border-t-[var(--review-blue)] bg-[var(--review-pale)]" : base ? "border-border border-t-[var(--review-blue)] bg-card" : "border-[var(--review-warm-line)] border-t-[var(--review-mustard)] bg-[var(--review-warm)]";
  return <section aria-label="Selected version status" role="status" className={cn("h-full rounded-xl border border-t-4 p-6", tone)}>
    <p className="flex items-center gap-2 text-xs text-muted-foreground">{version.submitted && !version.ownerDecision ? <Clock3 aria-hidden="true" className="size-4" /> : <ClipboardCheck aria-hidden="true" className="size-4" />}Selected version · Version {label}</p>
    <h2 className="mt-4 text-2xl font-bold leading-tight text-[var(--review-ink)]">{title}</h2>
    <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
  </section>;
}

type Props = { initialForecastId?: string; initialVersion?: string };
export function ReviewPage({ initialForecastId, initialVersion }: Props) {
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const versions = parseVersions(raw);
  const [forecastId, setForecastId] = useState<string | null>(initialForecastId ?? null);
  const [versionId, setVersionId] = useState<string | null>(initialVersion ?? null);
  const identity = useReviewIdentity();
  const userId = identity.actorId;
  const [query, setQuery] = useState("");
  const [editedOnly, setEditedOnly] = useState(false);
  const [expand, setExpand] = useState({ open: false, n: 0 });
  const [activeSection, setActiveSection] = useState("review-scope");
  const [rejecting, setRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const forecast = REVIEW_FORECASTS.find((item) => item.id === forecastId);
  const forecastVersions = versions.filter((item) => item.forecastId === forecastId).sort((a, b) => b.number - a.number);
  const version = versionId ? forecastVersions.find((item) => item.id === versionId || `v${item.number}` === versionId) : forecastVersions[0];
  const isApprover = userId === "owner";
  const user: ReviewUser = isApprover ? { id: `owner:${forecastId}`, name: forecast?.owner ?? "Global head / Approver", specialty: "Global team", stage: "owner" } : REVIEW_USERS.find((item) => item.id === userId) ?? REVIEW_USERS[0];
  useEffect(() => { setReviewIdentity({ actorId: isApprover ? "owner" : user.id, name: user.name, title: user.specialty, role: isApprover ? APPROVER_ROLE : REVIEWER_ROLE }); }, [isApprover, user.id, user.name, user.specialty]);
  useEffect(() => {
    const targets = ["review-scope", "review-structure", "review-parameters", "review-approval"].map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
    if (!targets.length) return;
    const observer = new IntersectionObserver((entries) => { const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]; if (visible) setActiveSection(visible.target.id); }, { rootMargin: "-170px 0px -55% 0px" });
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [version?.id]);

  const labels = versionLabels(forecastVersions);
  const labelOf = (item: ReviewVersion) => labels[item.id] ?? String(item.number);
  const parent = version ? derivedFromVersion(version, forecastVersions) : undefined;
  const baseVersion = forecastVersions.find((item) => item.number === Math.min(...forecastVersions.map((entry) => entry.number)));
  const isBase = version?.number === 1;
  const latestId = forecastVersions[0]?.id;
  const historical = !!version && version.id !== latestId;
  const canDecide = isApprover && !!version?.submitted && !version?.ownerDecision;
  const hasChanges = !!version && (version.edits.length > 0 || version.structural.length > 0);
  const state = version ? versionState(version) : undefined;
  const tables = version ? versionTables(version) : [];
  const needle = query.trim().toLowerCase();

  function persist(next: ReviewVersion[], message: string) {
    try { localStorage.setItem(REVIEW_STORAGE_KEY, JSON.stringify(next)); window.dispatchEvent(new Event("athena-review")); setError(""); setNotice(message); return true; }
    catch { setError("The version could not be saved. Allow browser storage and try again."); return false; }
  }
  function update(action: (current: ReviewVersion, actor: ReviewUser, at: string) => ReviewVersion, message: string) {
    if (!version) return false;
    try {
      const latest = parseVersions(snapshot());
      const current = latest.find((item) => item.id === version.id);
      if (!current) throw new Error("This version is unavailable. Reopen the forecast.");
      const updated = action(current, user, new Date().toISOString());
      return persist(latest.map((item) => item.id === updated.id ? updated : item), message);
    } catch (issue) { setError(issue instanceof Error ? issue.message : "Unable to save the review."); return false; }
  }
  const handlers = version ? {
    submitted: !!version.submitted, canDecide, decisions: version.decisions,
    onDecide: (id: string, status: "Approved" | "Rejected", reason: string) => update((current, actor, at) => decideItem(current, id, status, reason, actor, at), "Global head / Approver decision recorded."),
  } : undefined;
  const items = version ? decisionItems(version) : [];
  const approvedCount = version ? items.filter((id) => version.decisions[id]?.status === "Approved").length : 0;
  const editedTables = version ? new Set(version.edits.map((edit) => edit.tableId)).size : 0;
  const people = version ? new Set(version.edits.map((edit) => edit.by)).size : 0;
  function resetForecast() {
    if (!forecast || !window.confirm(`Reset the review of ${forecast.product} to its starting state? Edits and decisions made in this demo are discarded.`)) return;
    const fresh = initialReviewVersions().filter((item) => item.forecastId === forecast.id);
    const rest = parseVersions(snapshot()).filter((item) => item.forecastId !== forecast.id);
    if (persist([...rest, ...fresh], "Review reset to its starting state.")) { setVersionId(null); setRejecting(false); }
  }
  function reset() { setQuery(""); setEditedOnly(false); setNotice(""); setError(""); setRejecting(false); }
  const queue = REVIEW_FORECASTS.filter((item) => item.product.toLowerCase().includes(query.toLowerCase()));
  const tableShown = (id: string, title: string) => (!editedOnly || !!version?.edits.some((edit) => edit.tableId === id)) && (!needle || title.toLowerCase().includes(needle) || tableEdits(version?.edits ?? [], id).some((edit) => `${edit.by} ${edit.rowLabel}`.toLowerCase().includes(needle)));
  const lineage = version && { label: labelOf(version), parentLabel: parent ? labelOf(parent) : undefined, baseLabel: baseVersion ? labelOf(baseVersion) : "1",
    status: version.ownerDecision?.status === "Approved" ? "Approved by the Global head / Approver; it is the approved version." : version.submitted ? "Submitted and awaiting the Global head / Approver." : "A working version: it stays numbered under its predecessor until the Global head / Approver approves it, then becomes the next whole version." };

  return <div className={cn(styles.workspace, "mx-auto max-w-7xl space-y-6")}>
    <div className={cn("grid gap-4", forecast && version && "lg:grid-cols-2 lg:items-stretch")}>
      <div className={styles.heading}>
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground"><Link href="/" className="hover:text-[var(--review-blue)]">Dashboard</Link><ChevronRight className="size-3" /><button onClick={() => { setForecastId(null); reset(); }} className={forecast ? "hover:text-[var(--review-blue)]" : "text-foreground"}>Review</button>{forecast && <><ChevronRight className="size-3" /><span className="text-foreground">{forecast.product}</span></>}</nav>
        <p className="mt-4 text-sm font-medium text-[var(--review-blue)]">{isApprover ? "Global head / Approver review" : "Team review of an update in progress"}</p>
        <h1 className="mt-1 text-2xl font-bold text-[var(--review-ink)]">{forecast?.product ?? "Forecast review"}</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{forecast ? "How this version differs from Version 1: the Setup and selections, and every edit to the input tables, with who made it, when and why. The latest edit is the current value." : "Open a forecast to see how it has changed during the current update."}</p>
      </div>
      {forecast && version && <VersionStatus version={version} label={labelOf(version)} />}
    </div>
    {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
    {forecastId && !forecast && <p role="status" className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">No review dataset is connected for this forecast. Select an available product below.</p>}
    {forecast && versionId && !version && <p role="alert" className="rounded-lg border bg-[var(--review-pale)] p-4 text-sm">The requested version is not available for {forecast.product}. <button className="font-medium underline" onClick={() => setVersionId(null)}>Open the latest saved version</button>.</p>}

    {!forecast || !version || !state || !handlers || !lineage ? <Section title="Forecasts available for review" description="Select a forecast to load its Setup, input tables and saved versions.">
      <SearchInput value={query} onChange={setQuery} placeholder="Search products" />
      <Table><TableHeader><TableRow><TableHead>Product</TableHead><TableHead>Saved versions</TableHead><TableHead>Latest version status</TableHead><TableHead>Update deadline</TableHead><TableHead><span className="sr-only">Open review</span></TableHead></TableRow></TableHeader><TableBody>{queue.map((item) => {
        const saved = versions.filter((entry) => entry.forecastId === item.id).sort((a, b) => b.number - a.number);
        return <TableRow key={item.id} className="cursor-pointer" onClick={() => { setForecastId(item.id); setVersionId(null); reset(); }}><TableCell className="font-medium">{item.product}</TableCell><TableCell>{saved.length} versions</TableCell><TableCell><Pill good={saved[0].ownerDecision?.status === "Approved"}>{reviewVersionStatus(saved[0])}</Pill></TableCell><TableCell className="text-xs">{item.due}</TableCell><TableCell><Button variant="ghost" size="icon" aria-label={`Open review for ${item.product}`}><ArrowRight /></Button></TableCell></TableRow>;
      })}</TableBody></Table>
    </Section> : <>
      <div className="flex flex-wrap items-center justify-between gap-3"><button onClick={() => { setForecastId(null); reset(); }} className="inline-flex items-center gap-2 text-sm font-medium text-[var(--review-blue)]"><ArrowLeft className="size-4" /> All forecasts</button><Link href={`/forecast/${forecast.id}/scope`} className={buttonVariants({ variant: "outline" })}>Open Forecast <ArrowRight className="size-4" /></Link></div>
      <Section title="Version">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Selected version"><select className={inputClass} value={version.id} onChange={(event) => { setVersionId(event.target.value); reset(); }}>{forecastVersions.map((item) => <option key={item.id} value={item.id}>{`Version ${labelOf(item)}${item.number === baseVersion?.number ? " · Base case" : ""}`}</option>)}</select></Field>
          <Field label="Demo view / person"><select className={inputClass} value={userId} onChange={(event) => { const selected = REVIEW_USERS.find((item) => item.id === event.target.value); setReviewIdentity(selected ? { actorId: selected.id, name: selected.name, title: selected.specialty, role: REVIEWER_ROLE } : { actorId: "owner", name: forecast.owner, title: "Global team", role: APPROVER_ROLE }); setRejecting(false); }}>{REVIEW_USERS.map((item) => <option key={item.id} value={item.id}>{item.name} · Regional head / Reviewer</option>)}<option value="owner">{forecast.owner} · Global head / Approver</option></select></Field>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-muted-foreground">Illustrative example data, stored in this browser only. The demo person selector does not enforce permissions.</p>{/* <Button type="button" variant="outline" size="sm" onClick={resetForecast}>Reset this forecast&apos;s review</Button> */}</div>
        {(historical || version.submitted || isBase) && <p className="flex items-start gap-2 rounded-lg bg-[var(--review-pale)] p-3 text-sm"><LockKeyhole className="mt-0.5 size-4 shrink-0" />{isBase ? "Version 1 is preserved as loaded. Changes belong in a new iteration, made in the Forecast." : version.ownerDecision ? "The Global head / Approver's decision is recorded on this preserved version. Further edits belong in a new iteration." : version.submitted ? "This submitted version is preserved while the Global head / Approver reviews it. Further team edits belong in a new iteration." : "This earlier iteration is preserved. Continue edits in the latest iteration."}</p>}
      </Section>

      <nav aria-label="Sections of this review" className="sticky top-20 z-10 -mx-1 flex flex-wrap items-center gap-2 rounded-xl border bg-card/95 p-2 shadow-sm backdrop-blur">
        <ol className="flex flex-1 flex-wrap items-center gap-1.5">{([["review-scope", "Scope", ""], ["review-structure", "Structural changes", String(version.structural.length)], ["review-parameters", "Parameters", String(editedTables)], ["review-approval", "Submit / approve", ""]] as const).map(([id, label, count], index) => <li key={id}>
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

      <div id="review-scope" className="scroll-mt-44"><ScopeSection product={forecast.product} molecule={getForecast(forecast.id)?.molecule ?? state.values["molecule"]} therapyArea={getForecast(forecast.id)?.therapyArea ?? state.values["therapy-area"]} state={state} lineage={lineage} /></div>
      <div id="review-structure" className="scroll-mt-44"><StructuralSection structural={version.structural} state={state} parentLabel={parent ? labelOf(parent) : undefined} expand={expand} handlers={handlers} /></div>

      <div id="review-parameters" className="scroll-mt-44 space-y-5">
        <Section title="Parameters" description="The input tables of the Forecast Workspace pages under the selected configuration, in Forecast order. Every period and row is shown; edited cells are marked and each table's edit history sits directly beneath it.">
          <ul className="flex flex-wrap gap-2">{[[editedTables, editedTables === 1 ? "table edited" : "tables edited"], [version.edits.length, version.edits.length === 1 ? "edit" : "edits"], [people, people === 1 ? "person" : "people"]].map(([count, label]) => <li key={label} className="rounded-full border bg-card px-3 py-1 text-sm"><span className="font-bold text-[var(--review-ink)]">{count}</span> <span className="text-muted-foreground">{label}</span></li>)}</ul>
        </Section>
        <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3">
          <SearchInput value={query} onChange={setQuery} placeholder="Find a table, row or regional team member" />
          <button role="switch" aria-checked={editedOnly} onClick={() => setEditedOnly(!editedOnly)} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-medium hover:bg-muted">
            <span className={cn("relative h-6 w-11 rounded-full transition-colors", editedOnly ? "bg-[var(--review-teal)]" : "bg-muted-foreground/40")}><span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-all", editedOnly ? "left-[22px]" : "left-0.5")} /></span>
            Edited tables only
          </button>
        </div>
        {REVIEW_STEPS.map((step, index) => {
          const stepTables = tables.filter((table) => table.step === step.slug && tableShown(table.id, table.title));
          const edited = tables.filter((table) => table.step === step.slug && version.edits.some((edit) => edit.tableId === table.id)).length;
          return <section key={step.slug} aria-labelledby={`step-${step.slug}`} className="space-y-3">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--review-ink)] text-base font-bold text-white">{index + 1}</span>
              <div><p className="text-xs font-bold tracking-wide text-muted-foreground">Forecast step {index + 1} of {REVIEW_STEPS.length}</p><h3 id={`step-${step.slug}`} className="text-lg font-bold leading-tight text-[var(--review-ink)]">{step.label}</h3></div>
              <span className="ml-auto rounded-full bg-[var(--review-teal-soft)] px-3 py-1 text-sm font-medium text-[var(--review-teal)]">{edited} edited</span>
            </div>
            {stepTables.length ? <div className="divide-y overflow-hidden rounded-xl border bg-card shadow-sm">{stepTables.map((table) => <TableReview key={`${version.id}:${table.id}:${expand.n}`} table={table} edits={version.edits} baseRowIds={baseRowIds(table.id)} handlers={handlers} forceOpen={!!needle} defaultOpen={expand.n > 0 && expand.open} />)}</div>
              : <p className="rounded-xl border bg-card py-6 text-center text-sm text-muted-foreground">{editedOnly ? "No edited tables on this page in this version." : "No tables match your search."}</p>}
          </section>;
        })}
        {inactiveEditedTables(version).length > 0 && <section aria-label="Edits to tables outside the selected configuration" className="space-y-2 rounded-xl border bg-card p-4">
          <h3 className="text-base font-bold text-[var(--review-ink)]">Edits kept for tables outside the selected configuration</h3>
          <p className="text-sm text-muted-foreground">The configuration no longer uses these tables. Their edit history is preserved.</p>
          <ul className="space-y-2">{inactiveEditedTables(version).map((item) => <InactiveTableHistory key={item.tableId} title={item.title} tableId={item.tableId} edits={version.edits} />)}</ul>
        </section>}
        <section aria-labelledby="step-outputs" className="space-y-2 rounded-xl border bg-card p-4">
          <p className="text-xs font-bold tracking-wide text-muted-foreground">Forecast step: Outputs</p>
          <h3 id="step-outputs" className="text-lg font-bold leading-tight text-[var(--review-ink)]">Outputs</h3>
          <p className="text-sm text-muted-foreground">Outputs are calculated from the inputs above, so they have no edit history and Review does not recalculate them. Approved versions are compared in <Link href="/scenario-comparison" className="font-medium text-[var(--review-blue)] underline">Scenario Comparison</Link>.</p>
        </section>
      </div>

      <Section title="Workflow history" description="Submissions, decisions and iterations for this forecast version.">
        {version.workflow.length ? <ol className="space-y-2">{version.workflow.map((event) => <li key={event.id} className="rounded-lg border p-3 text-sm"><span className="font-bold">{event.text}</span> <span className="text-muted-foreground">· {event.by} · {formatDay(event.at)} {formatClock(event.at)} IST</span><p className="mt-1">{event.reason}</p></li>)}</ol> : <p className="text-sm text-muted-foreground">No submission or decision yet.</p>}
      </Section>

      <div id="review-approval" className="scroll-mt-44"><Section title={isApprover ? "Global head / Approver approval" : "Submit for approval"} description={isApprover ? "Approve or reject each structural change and edited table above, then decide on the whole version. Approval creates the next approved version." : "Step 1: the team agrees on the changes. Step 2: any team member submits this version to the Global head / Approver. Step 3: the Global head / Approver approves or rejects it."}>
        {version.ownerDecision ? <div className="rounded-lg border bg-muted/50 p-4"><p className="font-medium">Version {labelOf(version)} {version.ownerDecision.status.toLowerCase()} by {version.ownerDecision.by}</p><p className="mt-1 text-xs text-muted-foreground">{formatTimestamp(version.ownerDecision.at)}</p>{version.ownerDecision.reason && <p className="mt-2 text-sm">{version.ownerDecision.reason}</p>}<p className="mt-2 text-xs text-muted-foreground">{version.ownerDecision.status === "Rejected" ? "The team continues in a new iteration and addresses the reason." : "Approval does not publish the forecast or send it to SANITY."}</p></div>
          : isApprover ? (!version.submitted ? <div className="space-y-2 text-sm text-muted-foreground"><p>The team has not submitted this version, so there is nothing to decide here yet.</p>{forecastVersions.filter((item) => item.submitted && !item.ownerDecision).map((item) => <p key={item.id}>Version {labelOf(item)} is awaiting your decision. <button className="font-medium text-[var(--review-blue)] underline" onClick={() => { setVersionId(item.id); reset(); }}>Open it</button></p>)}</div> : <>
            <p className="text-sm text-muted-foreground">Submitted by {version.submitted.by} · {formatTimestamp(version.submitted.at)}. {approvedCount} of {items.length} items approved (structural changes and edited tables).</p>
            <div className="flex flex-wrap gap-2"><Button disabled={approvedCount !== items.length} onClick={() => update((current, actor, at) => decideReviewVersion(current, "Approved", "", actor, at), `Version ${labelOf(version)} approved by the Global head / Approver.`)}><Check /> Approve version</Button><Button variant="destructive" onClick={() => { setRejecting(!rejecting); setRejectionReason(""); }}>Reject version</Button></div>
            {rejecting && <form className="space-y-3 rounded-lg border p-4" onSubmit={(event) => { event.preventDefault(); if (update((current, actor, at) => decideReviewVersion(current, "Rejected", rejectionReason, actor, at), "Rejection and reason recorded.")) setRejecting(false); }}><label htmlFor="version-rejection" className="block text-sm font-medium">Reason for rejecting this version</label><textarea autoFocus required maxLength={1000} id="version-rejection" rows={3} className="w-full rounded-lg border bg-card p-3 text-sm" value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} /><Button type="submit" variant="destructive" disabled={!rejectionReason.trim()}>Record rejection</Button></form>}
          </>)
          : version.submitted ? <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-[var(--review-pale)] p-4"><span className="rounded-full bg-indigo-100 px-3 py-1 text-sm font-semibold text-indigo-900">Submitted</span><p className="text-sm">Submitted by <span className="font-bold">{version.submitted.by}</span> on {formatTimestamp(version.submitted.at)}. Waiting for <span className="font-bold">{forecast.owner}</span> (Global head / Approver) to approve or reject. This version is now locked; further changes go into a new iteration.</p></div>
          : <div className="flex flex-wrap items-center justify-between gap-3"><p className="max-w-xl text-sm text-muted-foreground">{isBase ? "Version 1 is the loaded forecast, so there is nothing to submit." : !hasChanges ? "There are no changes to submit." : <>Not submitted yet. Submitting sends this version to <span className="font-bold">{forecast.owner}</span>, the Global head / Approver, and locks it.</>}</p><Button disabled={!hasChanges || isBase} onClick={() => update(submitReviewVersion, `Version ${labelOf(version)} submitted to ${forecast.owner} for approval.`)}><Send /> Submit for approval</Button></div>}
      </Section></div>
    </>}
    <div className="flex items-start gap-3 rounded-xl border border-[var(--review-line)] bg-[var(--review-pale)] p-4"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-[var(--review-blue)]" /><div><p className="text-sm font-semibold text-[var(--review-ink)]">Review is the team&apos;s working history; Scenario Comparison is for approved versions</p><p className="mt-1 text-sm text-muted-foreground">Every edit appears in sequence with the latest as the working value. Once the Global head / Approver approves, the result becomes a new approved version and Scenario Comparison compares approved versions. Approval does not publish or send a version to SANITY.</p></div></div>
  </div>;
}
function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return <div className="relative w-full sm:max-w-80"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input aria-label={placeholder} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className={cn(inputClass, "pl-9")} /></div>;
}
