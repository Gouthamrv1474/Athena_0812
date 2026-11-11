"use client";

import * as React from "react";
import Link from "next/link";
import {
  CalendarClock,
  CheckCircle2,
  Gavel,
  Scale,
  ShieldAlert,
  ThumbsDown,
  ThumbsUp,
  Timer,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatTile } from "@/components/persona/stat-tile";
import { cn } from "@/lib/utils";

const ESCALATED_CASES = [
  {
    id: "esc-1",
    product: "SDZ-Aflibercept",
    forecastId: "sdz-aflibercept",
    matter: "Material Net Sales Erosion Exceeding Threshold (-$54M / -15.4%)",
    partiesInvolved: "CCO Platform Commercialization vs Regional Affiliates",
    triggerReason: "High-dose Eylea entry accelerated by 4 months; local price competition in EU5 tenders requires steeper discount.",
    priorReviews: "FC CoE technical QA confirmed model validity; Accountable Owner requested board arbitration on scenario choices.",
    thresholdType: "Net Sales Change > 5% & Absolute Variance > $50M",
    rulingStatus: "Deliberation In Progress",
    recommendedAction: "Approve Base Scenario with revised launch volume and supply buffer.",
  },
  {
    id: "esc-2",
    product: "SDZ-Ustekinumab",
    forecastId: "sdz-ustekinumab",
    matter: "Contested Commercial vs Supply Chain Allocation",
    partiesInvolved: "Strategic Supply Chain (STO) vs Commercial Head",
    triggerReason: "Commercial demand exceeds certified manufacturing batch capacity in 2027 by 18%.",
    priorReviews: "Reviewed at Pre-PSG 2a. Supply constraints require formal executive governance ruling.",
    thresholdType: "Supply Bottleneck / Capital Allocation",
    rulingStatus: "Scheduled for Hearing 17 November 2026",
    recommendedAction: "Authorize secondary CMO qualification.",
  },
];

const THRESHOLD_FRAMEWORK = [
  {
    criteria: "Launch Date Delay / Advancement",
    rule: "> 15 Days Shift",
    governanceGate: "Regional Director approval for local; Portfolio Review Board for Key Countries",
  },
  {
    criteria: "Forecast Value / Volume Variance",
    rule: "> 5% Delta vs Approved Plan",
    governanceGate: "Escalation to Executive Portfolio Board; cannot be auto-approved",
  },
  {
    criteria: "Key Country Launch Cancellation",
    rule: "Discontinuation of EU5 / US scope",
    governanceGate: "Mandatory GPC / BioLT / GLPLT Executive approval (Cannot be cancelled by region alone)",
  },
  {
    criteria: "Material Supply Bottleneck",
    rule: "Capacity deficit > 10% peak demand",
    governanceGate: "Executive Committee & STO joint arbitration",
  },
];

export function GovernanceDashboard() {
  const [boardDecision, setBoardDecision] = React.useState<"approved" | "rejected" | null>(null);

  return (
    <div className="space-y-6">
      {/* Governance KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          icon={ShieldAlert}
          accent="purple"
          label="Material Escalations Active"
          value="1 Case"
          note="SDZ-Aflibercept exceeding $50M limit"
        />
        <StatTile
          icon={Gavel}
          accent="amber"
          label="Board Hearings Scheduled"
          value="2 Decisions"
          note="Next sitting: 17 November 2026"
        />
        <StatTile
          icon={Timer}
          accent="navy"
          label="Avg. Ruling Cycle Time"
          value="5.0 Days"
          note="From escalation to binding ruling"
        />
        <StatTile
          icon={Scale}
          accent="emerald"
          label="Thresholds (illustrative)"
          value="4 Active"
          note="15-day / 5% / Key Country rules"
        />
      </div>

      {/* Main Governance Board Ruling Console */}
      <Card data-tour-id="ruling-console" className="border-border/80 shadow-xs">
        <CardHeader className="flex flex-col gap-1 border-b border-border/60 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-purple-100 text-purple-900">
                <Gavel className="size-4" />
              </span>
              <CardTitle className="text-lg text-navy-900">
                Executive Portfolio Governance &amp; Escalation Adjudication
              </CardTitle>
            </div>
            <CardDescription className="mt-1">
              Final authority on material matters, threshold breaches, and key country scope decisions. Athena preserves existing stage-gate governance.
            </CardDescription>
          </div>
          <Badge variant="outline" className="border-purple-300 text-purple-900">
            Final Authority
          </Badge>
        </CardHeader>

        <CardContent className="p-6 space-y-6">
          {ESCALATED_CASES.map((item) => (
            <div key={item.id} className="rounded-xl border border-border/80 bg-card p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-red-100 text-red-700">
                    <ShieldAlert className="size-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-navy-950">
                      {item.product}: {item.matter}
                    </h3>
                    <p className="text-xs text-muted-foreground">Parties: {item.partiesInvolved}</p>
                  </div>
                </div>
                <Badge variant="destructive" className="text-xs">
                  {item.thresholdType}
                </Badge>
              </div>

              <div className="grid gap-3 rounded-lg bg-muted/30 p-3.5 text-xs sm:grid-cols-2">
                <div>
                  <span className="font-semibold text-navy-900">Trigger Rationale:</span>
                  <p className="text-muted-foreground mt-0.5">{item.triggerReason}</p>
                </div>
                <div>
                  <span className="font-semibold text-navy-900">Prior Review &amp; Audit Trail:</span>
                  <p className="text-muted-foreground mt-0.5">{item.priorReviews}</p>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-purple-200 bg-purple-50/50 p-3 text-xs">
                <div>
                  <span className="font-semibold text-purple-950">Board Recommendation: </span>
                  <span className="text-purple-800">{item.recommendedAction}</span>
                </div>
                <Link
                  href={`/forecast/${item.forecastId}/demand-revenue`}
                  className="font-semibold text-purple-900 hover:underline"
                >
                  Inspect Forecast Dossier →
                </Link>
              </div>

              {/* Board Ruling Action */}
              <div className="flex items-center justify-between border-t border-border/60 pt-3">
                <span className="text-xs text-muted-foreground">
                  Status: <strong>{boardDecision ? "Binding Ruling Issued" : item.rulingStatus}</strong>
                </span>

                <div className="flex items-center gap-2">
                  {boardDecision === "approved" ? (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-900">
                      <CheckCircle2 className="size-4 text-emerald-600" /> Ruling Confirmed &amp; Ratified in Athena
                    </span>
                  ) : boardDecision === "rejected" ? (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-red-100 px-3 py-1.5 text-xs font-bold text-red-900">
                      <ThumbsDown className="size-4 text-red-600" /> Remanded to FC CoE for Re-calibration
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setBoardDecision("approved")}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-purple-800 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-purple-900 transition-colors"
                      >
                        <ThumbsUp className="size-3.5" /> Confirm Decision &amp; Ratify
                      </button>
                      <button
                        type="button"
                        onClick={() => setBoardDecision("rejected")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-navy-800 hover:bg-muted"
                      >
                        Remand for Re-work
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Approved Escalation & Threshold Framework */}
      <Card className="border-border/80 shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base text-navy-900">
              Threshold framework (memo draft, values TBD)
            </CardTitle>
            <Scale className="size-4 text-purple-800" />
          </div>
          <CardDescription>
            Explicit boundaries that trigger mandatory governance intervention
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border/60">
            {THRESHOLD_FRAMEWORK.map((rule, idx) => (
              <div key={idx} className="flex flex-col gap-1 p-4 px-6 text-xs sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-bold text-navy-900">{rule.criteria}</p>
                  <p className="text-muted-foreground mt-0.5">{rule.governanceGate}</p>
                </div>
                <div className="sm:text-right">
                  <Badge variant="secondary" className="font-mono text-[11px] text-purple-900">
                    {rule.rule}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Escalation independence & launch date governance */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/80 shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-purple-100 text-purple-900">
                <Scale className="size-4" />
              </span>
              <div>
                <CardTitle className="text-base text-navy-900">Escalation Is Independent of Process Approvals</CardTitle>
                <CardDescription>Escalation and workflow approval are separate tracks</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground leading-relaxed">
            Any approval step in the forecasting workflow is independent of the established escalation process. Where
            predefined escalation criteria, thresholds, or trigger conditions are met, the corresponding changes are
            escalated to the appropriate governance body regardless of whether the workflow step itself was approved.
            ATHENA changes how forecasts are generated and maintained — it does not replace, override, or circumvent
            existing business decision milestones, governance reviews, decision bodies, or stage-gate approvals.
          </CardContent>
        </Card>

        <Card className="border-border/80 shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-navy-100 text-navy-800">
                <CalendarClock className="size-4" />
              </span>
              <div>
                <CardTitle className="text-base text-navy-900">Launch Date Governance</CardTitle>
                <CardDescription>How Athena estimates and refines key-country launch dates</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground leading-relaxed">
            For Key Countries, Athena estimates launch dates from SANITY/IP system data and predefined business rules:
            the expected launch date is the <strong className="text-navy-900">later of</strong> the LoE/IP date or the
            regulatory approval date plus local market access timelines. Regions and Countries refine and confirm
            dates as products move closer to launch, with scenario planning reflecting development delays, approval
            timing, or earlier market opportunities.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
