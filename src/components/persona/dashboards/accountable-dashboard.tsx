"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Layers,
  PieChart,
  Send,
  Sliders,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/forecast/status-badge";
import { StatTile } from "@/components/persona/stat-tile";
import { cn } from "@/lib/utils";
import { FORECASTS, OUTPUTS, type ForecastStatus } from "@/lib/forecast-data";

const ACCOUNTABILITY_BY_PROJECT_TYPE = [
  {
    type: "Gx & AI — In-House",
    accountableParty: "CCO Gx Platform Pipeline team",
    handover: "Until PSG2 endorsement (launch within 5 yrs) or first scope submission, then CCO Platform Commercialization Team",
  },
  {
    type: "Gx & AI — Cross-regional BD",
    accountableParty: "CCO Gx Platform Pipeline team",
    handover: "Until PSG1a endorsement (allocation to BD), then CCO Platform Commercialization Team",
  },
  {
    type: "Gx & AI — Regional BD",
    accountableParty: "Region (single-region BD only)",
    handover: "From project ideation until launch — FC CoE still forecasts, but Region owns the final numbers",
  },
  {
    type: "GLP-1",
    accountableParty: "Platform Commercialization team",
    handover: "From project ideation until launch",
  },
  {
    type: "Bio (Biosimilars)",
    accountableParty: "CCO Bio Platform Pipeline team",
    handover: "Until L-3 (first key country launch), then CCO Bio Platform GMAA Team",
  },
];

const PORTFOLIO_PROJECTS = [
  {
    id: "sdz-ustekinumab",
    product: "SDZ-Ustekinumab",
    platform: "Bio Platform (CCO)",
    stage: "From L-3",
    launchTarget: "Mar 2027",
    status: "In review",
    selectedScenario: "Base Case",
    scenarios: {
      downside: { label: "Downside", val: OUTPUTS.downside.at(-1)!.netSales, peak: OUTPUTS.downside.at(-1)!.share },
      base: { label: "Base Case", val: OUTPUTS.base.at(-1)!.netSales, peak: OUTPUTS.base.at(-1)!.share },
      upside: { label: "Upside", val: OUTPUTS.upside.at(-1)!.netSales, peak: OUTPUTS.upside.at(-1)!.share },
    },
    consolidatedVariance: "+$18M vs initial guidance",
    readyForSignOff: true,
  },
  {
    id: "sdz-denosumab",
    product: "SDZ-Denosumab",
    platform: "Bio Platform (CCO)",
    stage: "From L-3",
    launchTarget: "Jan 2026",
    status: "Approved",
    selectedScenario: "Base Case",
    scenarios: {
      downside: { label: "Downside", val: 440, peak: 32 },
      base: { label: "Base Case", val: 538, peak: 41 },
      upside: { label: "Upside", val: 590, peak: 45 },
    },
    consolidatedVariance: "On Plan (Signed Off)",
    readyForSignOff: false,
  },
  {
    id: "sdz-edaravone",
    product: "SDZ-Edaravone",
    platform: "Gx In-House (CCO Pipeline)",
    stage: "Before L-3 (Scope Gate PSG-2a)",
    launchTarget: "Sep 2027",
    status: "Draft",
    selectedScenario: "Needs Selection",
    scenarios: {
      downside: { label: "Downside", val: 75, peak: 20 },
      base: { label: "Base Case", val: 96, peak: 27 },
      upside: { label: "Upside", val: 115, peak: 32 },
    },
    consolidatedVariance: "Awaiting Scenario Choice",
    readyForSignOff: true,
  },
  {
    id: "sdz-liraglutide",
    product: "SDZ-Liraglutide",
    platform: "GLP-1 Commercialization",
    stage: "From L-3",
    launchTarget: "Jun 2027",
    status: "Draft",
    selectedScenario: "In Calibration",
    scenarios: {
      downside: { label: "Downside", val: 220, peak: 17 },
      base: { label: "Base Case", val: 284, peak: 22 },
      upside: { label: "Upside", val: 340, peak: 28 },
    },
    consolidatedVariance: "-$12M (Launch shifted 2mo)",
    readyForSignOff: false,
  },
];

export function AccountableDashboard() {
  const [selectedScenarios, setSelectedScenarios] = React.useState<Record<string, string>>({
    "sdz-ustekinumab": "base",
    "sdz-edaravone": "base",
  });
  const [signedOff, setSignedOff] = React.useState<Record<string, boolean>>({});

  const handleScenarioChange = (id: string, scenarioKey: string) => {
    setSelectedScenarios((prev) => ({ ...prev, [id]: scenarioKey }));
  };

  const handleSignOff = (id: string) => {
    setSignedOff((prev) => ({ ...prev, [id]: true }));
  };

  return (
    <div className="space-y-6">
      {/* Strategic Portfolio Summary Header */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          icon={TrendingUp}
          accent="navy"
          label="Total 2031 Net Sales (Platform Base)"
          value={`$${FORECASTS.reduce((total, item) => total + item.netSales2031, 0).toLocaleString()}M`}
          note={`Same ${FORECASTS.length}-product baseline as the portfolio dashboard`}
        />
        <StatTile
          icon={Send}
          accent="gold"
          label="Pending Scenario Sign-off"
          value={`${2 - Object.keys(signedOff).length} Projects`}
          note="Due 14 November 2026 (Ustekinumab, Edaravone)"
        />
        <StatTile
          icon={PieChart}
          accent="navy"
          label="Avg. Peak Market Share"
          value="28.5%"
          note="Across Bio, GLP-1 & Gx pipeline"
        />
        <StatTile
          icon={AlertCircle}
          accent="red"
          label="Active Escalations"
          value="1"
          note="SDZ-Aflibercept exceeding $50M threshold"
        />
      </div>

      {/* Main Accountable Feature: Scenario Selection & Business Sign-off Console */}
      <Card data-tour-id="scenario-console" className="border-border/80 shadow-xs">
        <CardHeader className="flex flex-col gap-1 border-b border-border/60 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-navy-100 text-navy-800">
                <Sliders className="size-4" />
              </span>
              <CardTitle className="text-lg text-navy-900">
                Commercial Scenario Selection &amp; Sign-off Console
              </CardTitle>
            </div>
            <CardDescription className="mt-1">
              As the accountable owner, select 3 scenario ranges (Downside, Base, Upside) and provide binding commercial sign-off for SANITY transfer.
            </CardDescription>
          </div>
          <Badge variant="outline" className="w-fit border-navy-300 text-navy-800">
            Sign-off Authority
          </Badge>
        </CardHeader>

        <CardContent className="p-0">
          <div className="divide-y divide-border/60">
            {PORTFOLIO_PROJECTS.map((p) => {
              const currentChoice = selectedScenarios[p.id] || "base";
              const isSigned = signedOff[p.id] || p.status === "Approved";
              const currentVal =
                currentChoice === "downside"
                  ? p.scenarios.downside.val
                  : currentChoice === "upside"
                  ? p.scenarios.upside.val
                  : p.scenarios.base.val;
              const currentPeak =
                currentChoice === "downside"
                  ? p.scenarios.downside.peak
                  : currentChoice === "upside"
                  ? p.scenarios.upside.peak
                  : p.scenarios.base.peak;

              return (
                <div key={p.id} className="p-6 transition-colors hover:bg-muted/20">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/forecast/${p.id}/demand-revenue`}
                          className="text-base font-bold text-navy-900 hover:text-navy-600 hover:underline"
                        >
                          {p.product}
                        </Link>
                        <Badge variant="secondary" className="text-xs">
                          {p.platform}
                        </Badge>
                        <span className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                          {p.stage}
                        </span>
                        <StatusBadge status={p.status as ForecastStatus} />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Target Launch: <span className="font-semibold text-foreground">{p.launchTarget}</span> · Consolidated Variance:{" "}
                        <span className="font-medium text-navy-700">{p.consolidatedVariance}</span>
                      </p>
                    </div>

                    {/* Scenario Radio Group */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-muted-foreground mr-1">
                        Select Scenario:
                      </span>
                      {(["downside", "base", "upside"] as const).map((sKey) => {
                        const sc = p.scenarios[sKey];
                        const active = currentChoice === sKey;
                        return (
                          <button
                            key={sKey}
                            type="button"
                            disabled={isSigned}
                            onClick={() => handleScenarioChange(p.id, sKey)}
                            className={cn(
                              "flex flex-col rounded-lg border px-3 py-1.5 text-left text-xs transition-all",
                              active
                                ? "border-navy-700 bg-navy-800 text-white shadow-xs"
                                : "border-border bg-card text-muted-foreground hover:border-border/80 hover:text-foreground",
                              isSigned && "opacity-75 cursor-default"
                            )}
                          >
                            <span className={cn("text-[10px] font-semibold", active ? "text-gold-300" : "text-muted-foreground")}>
                              {sKey}
                            </span>
                            <span className="font-bold">${sc.val}M ({sc.peak}%)</span>
                          </button>
                        );
                      })}

                      {/* Sign-off Action */}
                      <div className="ml-2">
                        {isSigned ? (
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="size-4 text-emerald-600" /> Signed Off &amp; Locked
                          </span>
                        ) : p.readyForSignOff ? (
                          <button
                            type="button"
                            onClick={() => handleSignOff(p.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-gold-500 px-4 py-2 text-xs font-bold text-navy-950 shadow-xs hover:bg-gold-400 transition-colors"
                          >
                            <Send className="size-3.5" /> Sign-off Forecast
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
                            In Calibration (FC CoE)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Impact preview bar */}
                  <div className="mt-4 flex items-center gap-4 rounded-lg bg-muted/40 p-3 text-xs">
                    <span className="font-semibold text-navy-800">Selected Outlook:</span>
                    <span className="text-muted-foreground">
                      2031 Net Sales: <strong className="text-navy-900">${currentVal}M</strong>
                    </span>
                    <span className="text-muted-foreground">
                      {p.id === "sdz-ustekinumab" ? "2031 Market Share" : "Peak Market Share"}: <strong className="text-navy-900">{currentPeak}%</strong>
                    </span>
                    <span className="text-muted-foreground">
                      Transfer Target: <strong className="text-navy-900">SANITY &amp; APO</strong>
                    </span>
                    <Link
                      href={`/forecast/${p.id}/demand-revenue`}
                      className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-gold-700 hover:underline"
                    >
                      Inspect Bridge Analysis <ChevronRight className="size-3" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Strategic Governance & Escalation Radar */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/80 shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-red-100 text-red-700">
                <AlertCircle className="size-4" />
              </span>
              <div>
                <CardTitle className="text-base text-navy-900">Governance Escalation Tracker</CardTitle>
                <CardDescription>Changes breaching the 15-day launch date or &gt;5% value thresholds</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-lg border border-red-200 bg-red-50/50 p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold text-red-900">SDZ-Aflibercept: Net Sales Variance Exceeds -$50M</p>
                  <p className="mt-1 text-xs text-red-800">
                    High-dose competitor launch accelerated by 4 months. Material supply volume constraint identified.
                  </p>
                </div>
                <Badge variant="destructive" className="text-[10px]">Illustrative threshold breached</Badge>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-red-200/60 pt-2 text-xs">
                <span className="text-red-700">Escalated to: <strong>Executive Portfolio Board (ER)</strong></span>
                <Link href="/persona/governance" className="font-semibold text-red-800 hover:underline">
                  View Board Ruling →
                </Link>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card p-3 text-xs text-muted-foreground">
              <p className="font-semibold text-navy-900">Threshold rule (memo draft, values TBD; removed from the SME flow for now):</p>
              <p className="mt-0.5">
                Material changes (Launch date change &gt; 15 days or Value/volume change &gt; 5%) require Accountable escalation. Immaterial updates are logged and auto-approved within Athena.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Global Review Focus Check */}
        <Card className="border-border/80 shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-navy-100 text-navy-800">
                <Layers className="size-4" />
              </span>
              <div>
                <CardTitle className="text-base text-navy-900">Global Review Focus (Post L-3)</CardTitle>
                <CardDescription>Strategic oversight areas (Avoiding duplicate regional reviews)</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg border bg-muted/30 p-2.5">
                <p className="font-semibold text-navy-900">Consolidated Project Outlook</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">Global volume roll-up and regional consistency</p>
              </div>
              <div className="rounded-lg border bg-muted/30 p-2.5">
                <p className="font-semibold text-navy-900">Significant Forecast Deltas</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">Audit trail of adjustments &gt;5%</p>
              </div>
              <div className="rounded-lg border bg-muted/30 p-2.5">
                <p className="font-semibold text-navy-900">Key Markets Performance</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">EU5 + US + Canada strategic pricing posture</p>
              </div>
              <div className="rounded-lg border bg-muted/30 p-2.5">
                <p className="font-semibold text-navy-900">Supply &amp; Launch Implications</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">STO capacity alignment with final scenarios</p>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground italic">
              &quot;Global review should not become a second regional review process; focus strictly on major value drivers and strategic fit.&quot;
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Accountability classification varies by project type */}
      <Card className="border-border/80 shadow-xs">
        <CardHeader className="pb-3">
          <CardTitle className="text-base text-navy-900">Accountability Classification by Project Type</CardTitle>
          <CardDescription>
            Accountability is determined at individual project level, not at asset/molecule level, and shifts at defined handover gates.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border/60">
            {ACCOUNTABILITY_BY_PROJECT_TYPE.map((row) => (
              <div key={row.type} className="grid gap-1 p-4 px-6 text-xs sm:grid-cols-[1fr_1fr_2fr] sm:items-center sm:gap-4">
                <p className="font-bold text-navy-900">{row.type}</p>
                <p className="font-medium text-navy-700">{row.accountableParty}</p>
                <p className="text-muted-foreground leading-snug">{row.handover}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
