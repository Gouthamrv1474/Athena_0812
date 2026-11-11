"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Boxes,
  Check,
  CheckCircle2,
  Clock4,
  GitCommitHorizontal,
  Globe2,
  Map,
  PackageCheck,
  Users2,
  X,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatTile } from "@/components/persona/stat-tile";
import { cn } from "@/lib/utils";

// Source: 21 October 2026 progress review — Excel-style versioning with partial acceptance
// (a country's draft of N assumption changes can be partially accepted; only the accepted
// subset rolls into the next major version, the full draft stays in the audit trail).
const VERSION_DRAFT = {
  forecastId: "sdz-ustekinumab",
  product: "SDZ-Ustekinumab",
  country: "Germany (DE)",
  baseVersion: "v2.0",
  draftVersion: "v2.1",
  submittedBy: "Claire Dupont (Country Accountable, DE)",
  items: [
    { id: "item-1", label: "Hospital tender discount increased 35% → 42%", impact: "-$8.2M" },
    { id: "item-2", label: "Retail channel share rebalanced 30% → 33%", impact: "+$1.1M" },
    { id: "item-3", label: "Biosimilar competitor entry brought forward 2 months", impact: "-$3.4M" },
    { id: "item-4", label: "NSP floor price adjustment vs. originator benchmark", impact: "-$0.6M" },
    { id: "item-5", label: "Pre-filled syringe SKU pack configuration update", impact: "$0M" },
  ],
};

const COUNTRY_SUBMISSIONS = [
  {
    id: "sub-1",
    forecastId: "sdz-ustekinumab",
    product: "SDZ-Ustekinumab",
    country: "Germany (DE)",
    stage: "From L-3",
    driver: "Pricing Discount Increase",
    proposedChange: "Hospital tender discount increased from 35% to 42%",
    netSalesImpact: "-$8.2M (-3.8%)",
    evidence: "AOK & DAK Tender Results Q3 2026 attached",
    submittedBy: "Claire Dupont (Country Lead DE)",
    status: "Pending Regional Decision",
    withinThreshold: true, // within 5% volume/value rule
  },
  {
    id: "sub-2",
    forecastId: "sdz-ustekinumab",
    product: "SDZ-Ustekinumab",
    country: "France (FR)",
    stage: "From L-3",
    driver: "Competitive Entry Acceleration",
    proposedChange: "Earlier biosimilar competitor entry by 3 months",
    netSalesImpact: "-$14.5M (-6.4%)",
    evidence: "HAS Transparency Committee fast-track listing",
    submittedBy: "Jean-Paul M. (Country Lead FR)",
    status: "Requires Escalation Review",
    withinThreshold: false, // >5% value change triggers regional escalation
  },
  {
    id: "sub-3",
    forecastId: "sdz-aflibercept",
    product: "SDZ-Aflibercept",
    country: "Nordics Cluster",
    stage: "From L-3",
    driver: "Tender Volume Gain",
    proposedChange: "Win rate assumption adjusted to 65% in hospital tender",
    netSalesImpact: "+$6.1M (+4.1%)",
    evidence: "Amgros national tender award confirmation",
    submittedBy: "Astrid Lind (Nordics Commercial Lead)",
    status: "Pending Regional Decision",
    withinThreshold: true,
  },
  {
    id: "sub-4",
    forecastId: "sdz-denosumab",
    product: "SDZ-Denosumab",
    country: "Italy (IT)",
    stage: "From L-3",
    driver: "Pack Configuration Confirmed",
    proposedChange: "Pre-filled syringe 60mg/1mL pack structure confirmed",
    netSalesImpact: "Neutral ($0M)",
    evidence: "AIFA registration dossier alignment",
    submittedBy: "Matteo Rossi (Country Lead IT)",
    status: "Approved",
    withinThreshold: true,
  },
];

const PACK_CONFIG_GATE = [
  {
    forecastId: "sdz-ustekinumab",
    product: "SDZ-Ustekinumab",
    countryScope: "EU5 + Switzerland + Poland (7 Markets)",
    packStatus: "Confirmed for Regulatory Submission",
    submissionGate: "PSG-2a Scope Kick-off",
    dealStatus: "Validated with Affiliates",
    ready: true,
  },
  {
    forecastId: "sdz-denosumab",
    product: "SDZ-Denosumab",
    countryScope: "EU6 + Canada (8 Markets)",
    packStatus: "Confirmed for Regulatory Submission",
    submissionGate: "Scope Confirmed",
    dealStatus: "Fully Aligned",
    ready: true,
  },
  {
    forecastId: "sdz-edaravone",
    product: "SDZ-Edaravone",
    countryScope: "Germany, UK, Belgium (3 Markets)",
    packStatus: "Awaiting One-Off Country Alignment Loop",
    submissionGate: "Pre-Deal Signature Gate",
    dealStatus: "In Regional Review",
    ready: false,
  },
];

export function RegionDashboard() {
  const [decisions, setDecisions] = React.useState<Record<string, "approved" | "rejected" | null>>({});
  const [itemDecisions, setItemDecisions] = React.useState<Record<string, boolean | null>>(
    Object.fromEntries(VERSION_DRAFT.items.map((i) => [i.id, null]))
  );
  const [finalized, setFinalized] = React.useState(false);

  const handleDecision = (id: string, action: "approved" | "rejected") => {
    setDecisions((prev) => ({ ...prev, [id]: action }));
  };

  const setItemDecision = (id: string, accepted: boolean) => {
    setItemDecisions((prev) => ({ ...prev, [id]: accepted }));
  };

  const allItemsDecided = Object.values(itemDecisions).every((v) => v !== null);
  const acceptedCount = Object.values(itemDecisions).filter((v) => v === true).length;

  return (
    <div className="space-y-6">
      {/* Regional Operational KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          icon={Clock4}
          accent="emerald"
          label="Country Submissions Pending"
          value={String(4 - Object.keys(decisions).length)}
          note="Awaiting primary regional decision layer"
        />
        <StatTile
          icon={PackageCheck}
          accent="navy"
          label="Pack Configurations Confirmed"
          value="5 / 6"
          note="Before regulatory submission gate"
        />
        <StatTile
          icon={Users2}
          accent="gold"
          label="Affiliates Coordinated"
          value="9 Countries"
          note="Across Western & Central Europe clusters"
        />
        <StatTile
          icon={Globe2}
          accent="indigo"
          label="Regional Variance to Target"
          value="+3.4%"
          note="Consolidated view vs annual operating plan"
        />
      </div>

      {/* Main Regional Review Console: Approve / Reject / Modify Country Adjustments */}
      <Card className="border-border/80 shadow-xs">
        <CardHeader className="flex flex-col gap-1 border-b border-border/60 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
                <Globe2 className="size-4" />
              </span>
              <CardTitle className="text-lg text-navy-900">
                Regional Review &amp; Country Approval Layer (From L-3)
              </CardTitle>
            </div>
            <CardDescription className="mt-1">
              Region is the primary review and approval layer for local market adjustments before global consolidation.
            </CardDescription>
          </div>
          <Badge variant="outline" className="w-fit border-emerald-300 text-emerald-800">
            Regional Approval Authority
          </Badge>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-6">Country &amp; Forecast</TableHead>
                <TableHead>Proposed Local Change &amp; Driver</TableHead>
                <TableHead>Net Impact</TableHead>
                <TableHead>Documented Rationale</TableHead>
                <TableHead>Illustrative threshold check</TableHead>
                <TableHead className="pr-6 text-right">Regional Decision</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {COUNTRY_SUBMISSIONS.map((sub) => {
                const decision = decisions[sub.id];
                return (
                  <TableRow key={sub.id}>
                    <TableCell className="pl-6">
                      <p className="font-bold text-navy-900">{sub.country}</p>
                      <Link
                        href={`/forecast/${sub.forecastId}/demand-revenue`}
                        className="text-xs text-navy-600 hover:underline"
                      >
                        {sub.product}
                      </Link>
                      <p className="text-[10px] text-muted-foreground">{sub.submittedBy}</p>
                    </TableCell>
                    <TableCell>
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-navy-800">
                        {sub.driver}
                      </span>
                      <p className="text-xs font-medium text-foreground/90 mt-1">{sub.proposedChange}</p>
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          "tabular font-semibold text-xs",
                          sub.netSalesImpact.startsWith("+")
                            ? "text-emerald-700"
                            : sub.netSalesImpact.startsWith("-")
                            ? "text-amber-800"
                            : "text-muted-foreground"
                        )}
                      >
                        {sub.netSalesImpact}
                      </span>
                    </TableCell>
                    <TableCell>
                      <p className="text-xs text-muted-foreground max-w-xs leading-snug">{sub.evidence}</p>
                    </TableCell>
                    <TableCell>
                      {sub.withinThreshold ? (
                        <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
                          <Check className="size-3" /> Within illustrative 5% check
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 border border-amber-200">
                          <AlertTriangle className="size-3" /> Exceeds illustrative 5% check
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      {decision === "approved" || sub.status === "Approved" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                          <CheckCircle2 className="size-4" /> Approved
                        </span>
                      ) : decision === "rejected" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-red-600">
                          <X className="size-4" /> Rejected
                        </span>
                      ) : (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDecision(sub.id, "approved")}
                            className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white shadow-2xs hover:bg-emerald-700"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDecision(sub.id, "rejected")}
                            className="inline-flex items-center gap-1 rounded border border-border bg-card px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Version History & Partial Acceptance — mirrors Excel-style version history */}
      <Card data-tour-id="version-history" className="border-border/80 shadow-xs">
        <CardHeader className="flex flex-col gap-1 border-b border-border/60 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-navy-100 text-navy-800">
                <GitCommitHorizontal className="size-4" />
              </span>
              <CardTitle className="text-lg text-navy-900">Version History &amp; Partial Acceptance</CardTitle>
            </div>
            <CardDescription className="mt-1">
              A country draft doesn&apos;t have to be accepted or rejected as a whole — decide assumption by
              assumption. Only the accepted subset carries into the next major version; the full draft stays in the
              audit trail, Excel-style.
            </CardDescription>
          </div>
          <Badge variant="outline" className="w-fit border-navy-300 text-navy-800">
            {VERSION_DRAFT.product} · {VERSION_DRAFT.country}
          </Badge>
        </CardHeader>

        <CardContent className="space-y-4 p-6">
          {/* Version timeline */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-navy-800 px-3 py-1 font-bold text-white">{VERSION_DRAFT.baseVersion} · Published</span>
            <span className="text-muted-foreground">→</span>
            <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 font-bold text-amber-900">
              {VERSION_DRAFT.draftVersion} · Country Draft ({VERSION_DRAFT.items.length} changes)
            </span>
            <span className="text-muted-foreground">→</span>
            <span
              className={cn(
                "rounded-full px-3 py-1 font-bold",
                finalized ? "bg-emerald-600 text-white" : "border border-dashed border-border text-muted-foreground"
              )}
            >
              v3.0 {finalized ? `· Accepted (${acceptedCount}/${VERSION_DRAFT.items.length})` : "· Pending finalization"}
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground">Submitted by {VERSION_DRAFT.submittedBy}</p>

          {/* Per-assumption decisions */}
          <div className="divide-y divide-border/60 rounded-lg border border-border">
            {VERSION_DRAFT.items.map((item) => {
              const decision = itemDecisions[item.id];
              return (
                <div key={item.id} className="flex items-center justify-between gap-3 p-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-medium text-foreground/90">{item.label}</p>
                    <span
                      className={cn(
                        "tabular font-semibold",
                        item.impact.startsWith("+")
                          ? "text-emerald-700"
                          : item.impact.startsWith("-")
                          ? "text-amber-800"
                          : "text-muted-foreground"
                      )}
                    >
                      {item.impact}
                    </span>
                  </div>
                  {finalized ? (
                    decision ? (
                      <span className="inline-flex shrink-0 items-center gap-1 font-bold text-emerald-700">
                        <CheckCircle2 className="size-3.5" /> Accepted into v3.0
                      </span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 font-bold text-red-600">
                        <X className="size-3.5" /> Rejected (stays in v2.1 audit trail)
                      </span>
                    )
                  ) : (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setItemDecision(item.id, true)}
                        className={cn(
                          "rounded px-2.5 py-1 text-xs font-semibold transition-colors",
                          decision === true
                            ? "bg-emerald-600 text-white"
                            : "border border-border bg-card text-emerald-700 hover:bg-emerald-50"
                        )}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => setItemDecision(item.id, false)}
                        className={cn(
                          "rounded px-2.5 py-1 text-xs font-semibold transition-colors",
                          decision === false
                            ? "bg-red-600 text-white"
                            : "border border-border bg-card text-red-700 hover:bg-red-50"
                        )}
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[11px] text-muted-foreground">
              {finalized
                ? "v3.0 created — full 5-change draft (v2.1) remains available for audit."
                : `${Object.values(itemDecisions).filter((v) => v !== null).length} / ${VERSION_DRAFT.items.length} assumptions decided`}
            </span>
            {!finalized && (
              <button
                type="button"
                disabled={!allItemsDecided}
                onClick={() => setFinalized(true)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold shadow-xs transition-colors",
                  allItemsDecided
                    ? "bg-navy-800 text-white hover:bg-navy-700"
                    : "cursor-not-allowed bg-muted text-muted-foreground"
                )}
              >
                Finalize v3.0 with Accepted Changes
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Pack Configuration Governance & Country Scope Loop */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/80 shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-navy-100 text-navy-800">
                <PackageCheck className="size-4" />
              </span>
              <div>
                <CardTitle className="text-base text-navy-900">Pack Configuration Governance Gate</CardTitle>
                <CardDescription>Region confirms pack configs prior to regulatory filing</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {PACK_CONFIG_GATE.map((pkg) => (
              <div key={pkg.forecastId} className="flex items-center justify-between rounded-lg border p-3 text-xs">
                <div>
                  <p className="font-semibold text-navy-900">{pkg.product}</p>
                  <p className="text-muted-foreground">{pkg.countryScope}</p>
                  <p className="text-[11px] text-navy-700 mt-0.5">Gate: {pkg.submissionGate}</p>
                </div>
                <div className="text-right">
                  {pkg.ready ? (
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                      <CheckCircle2 className="size-3.5" /> Pack Confirmed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                      Alignment Loop Active
                    </span>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Operational Boundary Context */}
        <Card className="border-border/80 shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
                <Boxes className="size-4" />
              </span>
              <div>
                <CardTitle className="text-base text-navy-900">Regional Operating Mandate</CardTitle>
                <CardDescription>How Region fits into the forecasting lifecycle</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs text-muted-foreground">
            <p>
              <strong className="text-navy-900">Primary Approval Authority:</strong> From L-3, countries submit changes; Region approves or returns them. Once approved regionally, numbers proceed directly to FC CoE global consolidation.
            </p>
            <p>
              <strong className="text-navy-900">Gx &amp; AI Regional BD Accountability:</strong> For single-region BD projects, Region acts as the single accountable owner for final numbers, not CCO Platform.
            </p>
            <p>
              <strong className="text-navy-900">No Routine Country Burden Before L-3:</strong> Prior to L-3, country involvement is selective and coordinated by Region (e.g. Scope Kick-off PSG-2a), removing earlier bottom-up forecasting friction.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Europe aggregation model & post-submission decision rights */}
      <Card className="border-border/80 shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
              <Map className="size-4" />
            </span>
            <div>
              <CardTitle className="text-base text-navy-900">Europe Forecast Evolution &amp; Post-Submission Decisions</CardTitle>
              <CardDescription>How country-level forecasts roll up and how late changes are governed</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 text-xs text-muted-foreground sm:grid-cols-2">
          <div className="rounded-lg border bg-muted/30 p-3.5">
            <p className="font-semibold text-navy-900">Country-level from the outset</p>
            <p className="mt-1 leading-relaxed">
              Forecasts are built at the country level from the start, enabling aggregation into views such as EU6 + Rest of Europe. Where country-specific data is limited, common drivers apply initially and are replaced with granular country inputs as Region and Country teams become more engaged — avoiding a model restructure later.
            </p>
          </div>
          <div className="rounded-lg border bg-muted/30 p-3.5">
            <p className="font-semibold text-navy-900">Post-submission launch-scope changes</p>
            <p className="mt-1 leading-relaxed">
              Any change to launch scope after submission is decided at regional level. Platform governance (GPC / BioLT / GLPLT) escalation criteria remain unchanged — key-country stops still require platform governing-body approval, even though late-stage launch cancellation as a separate process becomes irrelevant.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
