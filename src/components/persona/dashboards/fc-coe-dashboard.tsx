"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Database,
  FlaskConical,
  Wand2,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatTile } from "@/components/persona/stat-tile";
import { cn } from "@/lib/utils";

// Source: Memo "Supplemental details - FC Input gathering" table (p.11-12)
const INPUT_OWNERSHIP_MAP = [
  { input: "Geography scope (Region / Country)", early: "CCO Platform", beforeL3: "CCO Platform (aligned with Region as needed)", fromL3: "CCO Platform / Region" },
  { input: "Product / molecule, dosage form & strength", early: "CCO Platform (Pipeline)", beforeL3: "CCO Platform (Pipeline)", fromL3: "Region" },
  { input: "Market segmentation & channels", early: "N/A except US", beforeL3: "CCO / Region", fromL3: "Region / Country" },
  { input: "Launch date inputs", early: "CCO Platform / Pipeline (SANITY)", beforeL3: "SANITY / CCO / Region (bridging gaps)", fromL3: "Region / Country" },
  { input: "Pack configuration", early: "SANITY / Platform (if applicable)", beforeL3: "SANITY / Platform / Region", fromL3: "SANITY / Platform / Region" },
  { input: "Events", early: "FC CoE (aligned with Platform)", beforeL3: "FC CoE (aligned with Region)", fromL3: "FC CoE (aligned with Region/Country)" },
  { input: "Methodology — Epi vs. volume / analog", early: "FC CoE (aligned with Platform)", beforeL3: "FC CoE (aligned with Region)", fromL3: "FC CoE (aligned with Region/Country)" },
  { input: "GX / SDZ market share", early: "FC CoE (aligned with Platform)", beforeL3: "FC CoE (aligned with Region)", fromL3: "FC CoE (aligned with Region/Country)" },
  { input: "Number of competitors", early: "Analog or Platform input", beforeL3: "Analog or Platform / Region input", fromL3: "Region / Country" },
  { input: "Market size", early: "FC CoE (aligned with Platform)", beforeL3: "FC CoE aligned with Region/Country for gaps", fromL3: "FC CoE aligned with Region/Country for gaps" },
  { input: "Originator list price", early: "FC CoE from Navlin", beforeL3: "FC CoE from Navlin / align with Region for gaps", fromL3: "FC CoE from Navlin / align with Region for gaps" },
  { input: "SDZ list & NSP discount", early: "FC CoE Analogs/Catalogue (aligned with Platform)", beforeL3: "FC CoE Analogs/Catalogue (Platform/Region)", fromL3: "FC CoE Analogs/Catalogue (Platform/Region)" },
  { input: "TPC (Total Patient Cost)", early: "SANITY / Platform", beforeL3: "SANITY / Platform (shared with Region)", fromL3: "SANITY / Platform (shared with Region)" },
];

const TECHNICAL_QA_PIPELINE = [
  {
    id: "sdz-ustekinumab",
    product: "SDZ-Ustekinumab",
    methodology: "Epidemiology-based Patient Flow (Navlin)",
    analogueSelected: "Stelara Biosimilar Uptake (Europe)",
    gapStatus: "Resolved",
    gapDetail: "Navlin list prices triangulated with EU5 tenders",
    qaStatus: "Ready for Consolidation",
    elasticityCheck: "Passed (1.27x)",
    activeScenarios: 3,
  },
  {
    id: "sdz-daptomycin",
    product: "SDZ-Daptomycin",
    methodology: "Volume Analogue (Cubicin hospital curve)",
    analogueSelected: "IV Anti-infective Generic curve",
    gapStatus: "Active Gap",
    gapDetail: "Need SME input on German hospital tender discount",
    qaStatus: "In QA Calibration",
    elasticityCheck: "Under Review",
    activeScenarios: 3,
  },
  {
    id: "sdz-liraglutide",
    product: "SDZ-Liraglutide",
    methodology: "Market Share S-Curve (Victoza GLP-1)",
    analogueSelected: "First-wave peptide injectable analogue",
    gapStatus: "Resolved",
    gapDetail: "Regenerated after country price proposals",
    qaStatus: "QA Passed",
    elasticityCheck: "Passed (0.95x)",
    activeScenarios: 3,
  },
  {
    id: "sdz-edaravone",
    product: "SDZ-Edaravone",
    methodology: "Rare Disease Patient Registry Flow",
    analogueSelected: "Radicava ALS Orphan uptake",
    gapStatus: "Triangulating Data",
    gapDetail: "Bridging incident patient count in UK/Belgium",
    qaStatus: "In Model Setup",
    elasticityCheck: "Pending",
    activeScenarios: 3,
  },
];

const ASSUMPTIONS_CATALOGUE = [
  {
    category: "Market Share Dynamics",
    assumption: "Biosimilar Wave 1 Penetration",
    source: "Central Assumptions Catalogue v3.2",
    robustnessScore: "98% (High)",
    appliedIn: "SDZ-Ustekinumab, SDZ-Denosumab",
  },
  {
    category: "Pricing & Discounts",
    assumption: "Navlin EU5 Originator Net Price Degradation",
    source: "Navlin Live Feed & Historical Actuals",
    robustnessScore: "94% (High)",
    appliedIn: "All Live Forecasts",
  },
  {
    category: "Epidemiology Triangulation",
    assumption: "Plaque Psoriasis Moderate-to-Severe Incidence",
    source: "Literature Meta-Analysis + CoE Triangulation",
    robustnessScore: "91% (High)",
    appliedIn: "SDZ-Ustekinumab",
  },
  {
    category: "Tender Dynamics",
    assumption: "Nordic Hospital Tender Erosion Velocity",
    source: "Historic Generic Tender Registry",
    robustnessScore: "87% (Medium)",
    appliedIn: "SDZ-Aflibercept, SDZ-Daptomycin",
  },
];

export function FcCoeDashboard() {
  const [activeTab, setActiveTab] = React.useState<"qa" | "catalogue" | "ownership">("qa");

  return (
    <div className="space-y-6">
      {/* Top QA Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          icon={FlaskConical}
          accent="indigo"
          label="Models in Technical QA"
          value="3"
          note="Pre-consolidation validation active"
        />
        <StatTile
          icon={Database}
          accent="emerald"
          label="Assumptions Standardized"
          value="11 Sets"
          note="From Central Assumptions Catalogue"
        />
        <StatTile
          icon={AlertTriangle}
          accent="amber"
          label="Open Information Gaps"
          value="2 Gaps"
          note="Proactively triangulating before SME request"
        />
        <StatTile
          icon={Wand2}
          accent="navy"
          label="Avg. Generation Cycle Time"
          value="1.8 Days"
          note="Baseline to calibrated outputs"
        />
      </div>

      {/* Main CoE Workbench: Technical Quality Assurance & Model Rigor */}
      <Card className="border-border/80 shadow-xs">
        <CardHeader className="flex flex-col gap-2 border-b border-border/60 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-indigo-100 text-indigo-800">
                <FlaskConical className="size-4" />
              </span>
              <CardTitle className="text-lg text-navy-900">
                Technical Quality Assurance &amp; Consolidation Workbench
              </CardTitle>
            </div>
            <CardDescription className="mt-1">
              Per Athena Mandate §3.2: FC CoE owns forecast technical quality—beyond consolidating stakeholder inputs—translating evidence into methodologically consistent models, ranges, and analogues.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("qa")}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                activeTab === "qa" ? "bg-navy-800 text-white" : "bg-muted text-muted-foreground hover:text-foreground"
              )}
            >
              QA &amp; Gaps ({TECHNICAL_QA_PIPELINE.length})
            </button>
            <button
              onClick={() => setActiveTab("catalogue")}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                activeTab === "catalogue" ? "bg-navy-800 text-white" : "bg-muted text-muted-foreground hover:text-foreground"
              )}
            >
              Assumptions Catalogue ({ASSUMPTIONS_CATALOGUE.length})
            </button>
            <button
              onClick={() => setActiveTab("ownership")}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                activeTab === "ownership" ? "bg-navy-800 text-white" : "bg-muted text-muted-foreground hover:text-foreground"
              )}
            >
              Input Ownership Map
            </button>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {activeTab === "ownership" ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-6">Forecast Input</TableHead>
                    <TableHead>Early Evaluation</TableHead>
                    <TableHead>Before L-3</TableHead>
                    <TableHead className="pr-6">From L-3</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {INPUT_OWNERSHIP_MAP.map((row) => (
                    <TableRow key={row.input}>
                      <TableCell className="pl-6 font-semibold text-navy-900">{row.input}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{row.early}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{row.beforeL3}</TableCell>
                      <TableCell className="pr-6 text-xs font-medium text-navy-700">{row.fromL3}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <p className="border-t border-border/60 px-6 py-3 text-[11px] text-muted-foreground italic">
                Latest thinking per Athena Memo — ownership of each input is still under discussion and subject to change.
              </p>
            </div>
          ) : activeTab === "qa" ? (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-6">Forecast Asset</TableHead>
                  <TableHead>Methodology &amp; Analogue</TableHead>
                  <TableHead>Information Gap Resolution</TableHead>
                  <TableHead>Elasticity Check</TableHead>
                  <TableHead>QA Status</TableHead>
                  <TableHead className="pr-6 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {TECHNICAL_QA_PIPELINE.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="pl-6 font-semibold text-navy-900">
                      <Link href={`/forecast/${row.id}/market`} className="hover:underline">
                        {row.product}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <p className="text-xs font-medium text-navy-800">{row.methodology}</p>
                      <p className="text-[11px] text-muted-foreground">Analogue: {row.analogueSelected}</p>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            "size-2 rounded-full",
                            row.gapStatus === "Resolved"
                              ? "bg-emerald-500"
                              : row.gapStatus === "Active Gap"
                              ? "bg-amber-500"
                              : "bg-indigo-500"
                          )}
                        />
                        <span className="text-xs font-semibold text-navy-800">{row.gapStatus}</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-0.5">{row.gapDetail}</p>
                    </TableCell>
                    <TableCell>
                      <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
                        {row.elasticityCheck}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={cn(
                          "text-xs font-medium",
                          row.qaStatus === "Ready for Consolidation"
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : row.qaStatus === "QA Passed"
                            ? "bg-navy-50 text-navy-800 border-navy-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        )}
                      >
                        {row.qaStatus}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      <Link
                        href={`/forecast/${row.id}/market`}
                        className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-semibold text-navy-700 shadow-2xs hover:bg-navy-50"
                      >
                        Validate Model <ArrowRight className="size-3" />
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="divide-y divide-border/60">
              {ASSUMPTIONS_CATALOGUE.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-4 px-6 hover:bg-muted/20">
                  <div className="space-y-0.5">
                    <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-indigo-700">
                      {item.category}
                    </span>
                    <p className="text-sm font-semibold text-navy-900">{item.assumption}</p>
                    <p className="text-xs text-muted-foreground">
                      Source: {item.source} · Applied In: <strong className="text-foreground">{item.appliedIn}</strong>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="size-3.5" /> Robustness: {item.robustnessScore}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Proactive Gap Closure & Data Triangulation Protocol */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/80 shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-indigo-100 text-indigo-800">
                <Wand2 className="size-4" />
              </span>
              <div>
                <CardTitle className="text-base text-navy-900">Proactive Information Gap Protocol</CardTitle>
                <CardDescription>Athena Memo p.5: Close gaps centrally before requesting SME support</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="rounded-lg border bg-muted/30 p-3 space-y-1.5">
              <div className="flex items-center justify-between font-semibold text-navy-900">
                <span>1. Central Assumptions Catalogue</span>
                <span className="text-emerald-700">Primary Source</span>
              </div>
              <p className="text-muted-foreground">Standardized cross-molecule parameters for penetration, uptake curve, and class degradation.</p>
            </div>
            <div className="rounded-lg border bg-muted/30 p-3 space-y-1.5">
              <div className="flex items-center justify-between font-semibold text-navy-900">
                <span>2. Analogue-Based Modeling</span>
                <span className="text-indigo-700">Active (4 models)</span>
              </div>
              <p className="text-muted-foreground">Historical launch analogues matched by therapy class, hospital vs retail channel, and competitor density.</p>
            </div>
            <div className="rounded-lg border bg-muted/30 p-3 space-y-1.5">
              <div className="flex items-center justify-between font-semibold text-navy-900">
                <span>3. Targeted SME Escalation (Only on Exception)</span>
                <span className="text-amber-700">2 Pending Queries</span>
              </div>
              <p className="text-muted-foreground">Engage country/regional subject experts only after data triangulation fails to resolve the gap.</p>
            </div>
          </CardContent>
        </Card>

        {/* Global Consolidation Checklist */}
        <Card className="border-border/80 shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
                <Database className="size-4" />
              </span>
              <div>
                <CardTitle className="text-base text-navy-900">Audit-Ready Decision &amp; Traceability Record</CardTitle>
                <CardDescription>Section 3.2 Decision Rights: Maintain full model lineage</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/50 p-2.5">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
              <div>
                <span className="font-semibold text-emerald-950">Timestamps &amp; Model Versioning:</span>
                <p className="text-emerald-800 mt-0.5">Every adjustment retains author, evidence link, and calculation delta.</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-lg border border-border bg-card p-2.5">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-navy-600" />
              <div>
                <span className="font-semibold text-navy-900">SANITY &amp; APO Technical Export:</span>
                <p className="text-muted-foreground mt-0.5">Automated synchronization of approved Base, Upside, and Downside scenarios.</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-lg border border-border bg-card p-2.5">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-navy-600" />
              <div>
                <span className="font-semibold text-navy-900">Multi-Channel Consistency:</span>
                <p className="text-muted-foreground mt-0.5">Harmonizes Retail, Hospital, and Tender volume across European clusters.</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
