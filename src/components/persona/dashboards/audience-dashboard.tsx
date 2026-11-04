"use client";

import * as React from "react";
import Link from "next/link";
import {
  Clock4,
  Eye,
  Globe2,
  Layers,
  Lock,
  RefreshCw,
  ShieldOff,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatTile } from "@/components/persona/stat-tile";
import { cn } from "@/lib/utils";

type RollupLevel = "country" | "region" | "cluster" | "global";

const ROLLUP_LABELS: Record<RollupLevel, string> = {
  country: "Country",
  region: "Region",
  cluster: "Cluster",
  global: "Global",
};

// Forecasting always runs at country level (per Athena design); these are illustrative
// consolidation rows at each rollup level for one published asset.
const OUTPUT_ROWS: Record<RollupLevel, { name: string; netSales2031: string; share: string }[]> = {
  country: [
    { name: "Germany", netSales2031: "$142M", share: "34.5%" },
    { name: "France", netSales2031: "$98M", share: "28.1%" },
    { name: "United Kingdom", netSales2031: "$86M", share: "31.0%" },
    { name: "Italy", netSales2031: "$61M", share: "25.4%" },
    { name: "Spain", netSales2031: "$25M", share: "22.8%" },
  ],
  region: [
    { name: "Western Europe", netSales2031: "$326M", share: "30.2%" },
    { name: "Nordics Cluster", netSales2031: "$54M", share: "27.6%" },
    { name: "Canada", netSales2031: "$32M", share: "24.1%" },
  ],
  cluster: [
    { name: "EU6 + Rest of Europe", netSales2031: "$380M", share: "29.6%" },
    { name: "North America", netSales2031: "$32M", share: "24.1%" },
  ],
  global: [{ name: "SDZ-Ustekinumab — Global Consolidated", netSales2031: "$412M", share: "28.5%" }],
};

export function AudienceDashboard() {
  const [rollup, setRollup] = React.useState<RollupLevel>("region");

  return (
    <div className="space-y-6">
      {/* Read-only mode banner */}
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
        <ShieldOff className="size-4 shrink-0 text-slate-500" />
        <p>
          <strong className="font-semibold text-slate-900">Read-only access.</strong> This role never sees an
          in-progress draft — only the current published (source-of-truth) version. Access is provisioned by the
          Forecast Owner; it cannot be self-requested.
        </p>
      </div>

      {/* Audience KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={Eye} accent="navy" label="Published Forecasts Visible" value="6" note="Current source-of-truth versions only" />
        <StatTile icon={RefreshCw} accent="emerald" label="Last Sync from SANITY" value="2 hrs ago" note="Auto-refreshed on every major publish" />
        <StatTile icon={Layers} accent="indigo" label="Default Rollup Level" value="Region" note="Switchable to Country, Cluster or Global" />
        <StatTile icon={Lock} accent="amber" label="Edit / Approval Rights" value="0" note="Read-only, provisioned by Forecast Owner" />
      </div>

      {/* Consolidated Output Viewer */}
      <Card data-tour-id="rollup-viewer" className="border-border/80 shadow-xs">
        <CardHeader className="flex flex-col gap-2 border-b border-border/60 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                <Globe2 className="size-4" />
              </span>
              <CardTitle className="text-lg text-navy-900">Consolidated Output Viewer</CardTitle>
            </div>
            <CardDescription className="mt-1">
              Forecasting always happens at Country level; this view rolls outputs up using the standard
              Country → Region → Cluster → Global mapping — the same grouping used for dashboarding and consolidation.
            </CardDescription>
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/40 p-1">
            {(Object.keys(ROLLUP_LABELS) as RollupLevel[]).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setRollup(level)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                  rollup === level ? "bg-navy-800 text-white" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {ROLLUP_LABELS[level]}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-6">{ROLLUP_LABELS[rollup]}</TableHead>
                <TableHead>2031 Net Sales</TableHead>
                <TableHead className="pr-6">Peak Market Share</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {OUTPUT_ROWS[rollup].map((row) => (
                <TableRow key={row.name}>
                  <TableCell className="pl-6 font-semibold text-navy-900">{row.name}</TableCell>
                  <TableCell className="tabular text-xs font-medium text-navy-700">{row.netSales2031}</TableCell>
                  <TableCell className="pr-6 text-xs text-muted-foreground">{row.share}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="flex items-center justify-between border-t border-border/60 px-6 py-3 text-[11px] text-muted-foreground">
            <span>Source: SDZ-Ustekinumab — published v3.0, 14 November 2026, signed off by Nalina Sen</span>
            <Link href="/persona/accountable" className="font-semibold text-navy-700 hover:underline">
              View accountable sign-off →
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Access provisioning note */}
      <Card className="border-border/80 shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-navy-100 text-navy-800">
              <Clock4 className="size-4" />
            </span>
            <div>
              <CardTitle className="text-base text-navy-900">How Audience Access Works</CardTitle>
              <CardDescription>Top-down provisioning only — confirmed in the 21 October 2026 progress review</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 text-xs text-muted-foreground sm:grid-cols-3">
          <div className="rounded-lg border bg-muted/30 p-3">
            <p className="font-semibold text-navy-900">1. Owner grants access</p>
            <p className="mt-1 leading-relaxed">
              The Forecast Owner decides who gets read-only visibility — audience members cannot request access to a
              forecast they don&apos;t already know exists.
            </p>
          </div>
          <div className="rounded-lg border bg-muted/30 p-3">
            <p className="font-semibold text-navy-900">2. Always the published version</p>
            <p className="mt-1 leading-relaxed">
              Audience views track whichever major version is currently live (e.g. v3.0) — never a country or
              region draft still under review.
            </p>
          </div>
          <div className="rounded-lg border bg-muted/30 p-3">
            <p className="font-semibold text-navy-900">3. No write surface</p>
            <p className="mt-1 leading-relaxed">
              There is no edit, comment, or approval control anywhere in this view — distinguishing it from the
              Forecast Owner and Country Accountable task-based roles.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
