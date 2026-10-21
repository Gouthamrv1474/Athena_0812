"use client";

import * as React from "react";
import {
  Bell,
  CheckCircle2,
  PlusCircle,
  Send,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatTile } from "@/components/persona/stat-tile";

// Source: Memo "Automated Forecast Updates" (p.12)
const AUTOMATED_TRIGGER_TYPES = [
  "Launch date changes",
  "Development or regulatory milestone updates",
  "Probability of Success (PoS) changes",
  "Market size updates",
  "Pricing changes",
  "Competitive landscape updates",
  "Product discontinuation / reactivation",
];

const TRIGGER_EVENTS = [
  {
    id: "trig-1",
    initiatingFunction: "Launch Management (LM)",
    forecastId: "sdz-liraglutide",
    product: "SDZ-Liraglutide",
    eventType: "Regulatory Launch Shift",
    eventDetail: "Device combination testing delayed European submission by 2 months (New Launch: Aug 2027)",
    dateLogged: "Yesterday",
    status: "In FC CoE Intake",
    actionRequired: "FC CoE regenerates S-Curve",
  },
  {
    id: "trig-2",
    initiatingFunction: "Business Development (BD)",
    forecastId: "sdz-edaravone",
    product: "SDZ-Edaravone",
    eventType: "Deal Term Amendment",
    eventDetail: "Partner co-promotion royalty renegotiated from 12% to 9.5% for Central Europe",
    dateLogged: "3 days ago",
    status: "Processed & Model Updated",
    actionRequired: "Approved at Deal Gate PSG-1a",
  },
  {
    id: "trig-3",
    initiatingFunction: "Project Management (PM)",
    forecastId: "sdz-ustekinumab",
    product: "SDZ-Ustekinumab",
    eventType: "Clinical Milestone Achievement",
    eventDetail: "Bioequivalence study primary endpoint achieved with 99.4% confidence interval",
    dateLogged: "Last week",
    status: "Completed",
    actionRequired: "Probability of Success (PoS) adjusted to 95%",
  },
];

export function StakeholdersDashboard() {
  const [created, setCreated] = React.useState(false);
  const [formData, setFormData] = React.useState({
    functionName: "Business Development (BD)",
    product: "SDZ-Denosumab",
    triggerType: "Milestone Update / Licensing Term",
    scope: "EU5 + Canada Scope Expansion",
    description: "Amended supply pricing agreement with bulk drug manufacturer securing +5% gross margin.",
  });

  return (
    <div className="space-y-6">
      {/* Stakeholders Operational KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          icon={PlusCircle}
          accent="cyan"
          label="Update Triggers Logged"
          value={created ? "6 Triggers" : "5 Triggers"}
          note="BD (2), PM (2), LM (1)"
        />
        <StatTile
          icon={Bell}
          accent="amber"
          label="Awaiting CoE Intake"
          value="2 Requests"
          note="Clarification queries pending response"
        />
        <StatTile
          icon={CheckCircle2}
          accent="emerald"
          label="Outcome Notifications"
          value="8 Received"
          note="Synced back to upstream systems"
        />
        <StatTile
          icon={Send}
          accent="navy"
          label="Avg. Trigger Turnaround"
          value="4.1 Days"
          note="Event log to updated forecast"
        />
      </div>

      {/* Main Stakeholder Feature: Trigger Initiation Portal */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="border-border/80 shadow-xs lg:col-span-2">
          <CardHeader className="border-b border-border/60 pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex size-7 items-center justify-center rounded-lg bg-cyan-100 text-cyan-800">
                  <PlusCircle className="size-4" />
                </span>
                <CardTitle className="text-lg text-navy-900">
                  Initiate Authorized Forecast Update Request
                </CardTitle>
              </div>
              <Badge variant="outline" className="border-cyan-300 text-cyan-800">
                Athena Mandate §3.5
              </Badge>
            </div>
            <CardDescription className="mt-1">
              Per Athena Memo p.7 &amp; p.9: BD, PM, or LM can trigger forecast assessments based on business events, milestone updates, or regulatory shifts.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-navy-900">Authorized Function</label>
                <select
                  value={formData.functionName}
                  onChange={(e) => setFormData({ ...formData, functionName: e.target.value })}
                  className="mt-1.5 h-9 w-full rounded-md border border-input bg-card px-3 text-xs"
                >
                  <option>Business Development (BD)</option>
                  <option>Launch Management (LM)</option>
                  <option>Project Management (PM)</option>
                  <option>Strategic Supply &amp; STO</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-navy-900">Affected Forecast Asset</label>
                <select
                  value={formData.product}
                  onChange={(e) => setFormData({ ...formData, product: e.target.value })}
                  className="mt-1.5 h-9 w-full rounded-md border border-input bg-card px-3 text-xs"
                >
                  <option>SDZ-Ustekinumab</option>
                  <option>SDZ-Denosumab</option>
                  <option>SDZ-Edaravone</option>
                  <option>SDZ-Liraglutide</option>
                  <option>SDZ-Aflibercept</option>
                  <option>SDZ-Daptomycin</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-navy-900">Trigger Event Classification</label>
                <select
                  value={formData.triggerType}
                  onChange={(e) => setFormData({ ...formData, triggerType: e.target.value })}
                  className="mt-1.5 h-9 w-full rounded-md border border-input bg-card px-3 text-xs"
                >
                  <option>Launch Timing / Regulatory Date Shift</option>
                  <option>Development Milestone Achievement</option>
                  <option>Milestone Update / Licensing Term</option>
                  <option>Supply Bottleneck / Capacity Change</option>
                  <option>Pre-Deal Signature Scope Gate</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-navy-900">Affected Scope / Geographies</label>
                <input
                  type="text"
                  value={formData.scope}
                  onChange={(e) => setFormData({ ...formData, scope: e.target.value })}
                  className="mt-1.5 h-9 w-full rounded-md border border-input bg-card px-3 text-xs font-medium"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-navy-900">
                Business Evidence &amp; Specific Parameters Changed
              </label>
              <textarea
                rows={2}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-input bg-card p-2.5 text-xs leading-relaxed"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] text-muted-foreground">
                Automated intake route: FC CoE (Dr. Gaurav Verma) &amp; Commercial Owner
              </span>
              <button
                type="button"
                onClick={() => setCreated(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-cyan-800 transition-colors"
              >
                {created ? (
                  <>
                    <CheckCircle2 className="size-4" /> Trigger Queued for FC CoE Assessment
                  </>
                ) : (
                  <>
                    <Send className="size-3.5" /> Submit Event Trigger
                  </>
                )}
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Live Event Stream */}
        <Card className="border-border/80 shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base text-navy-900">Trigger Audit Log</CardTitle>
              <Bell className="size-4 text-cyan-700" />
            </div>
            <CardDescription>Active cross-functional triggers</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {TRIGGER_EVENTS.map((trig) => (
              <div key={trig.id} className="rounded-lg border p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-navy-900">{trig.product}</span>
                  <Badge variant="secondary" className="text-[10px]">
                    {trig.initiatingFunction}
                  </Badge>
                </div>
                <p className="font-semibold text-cyan-900 text-[11px]">{trig.eventType}</p>
                <p className="text-muted-foreground text-[11px] leading-snug">{trig.eventDetail}</p>
                <div className="flex items-center justify-between border-t border-border/60 pt-1 text-[10px] text-muted-foreground">
                  <span>Logged {trig.dateLogged}</span>
                  <span className="font-semibold text-emerald-700">{trig.status}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Automated trigger taxonomy — Memo p.12 */}
      <Card className="border-border/80 shadow-xs">
        <CardHeader className="pb-3">
          <CardTitle className="text-base text-navy-900">Automated Forecast Update Triggers</CardTitle>
          <CardDescription>
            Athena Memo p.12: beyond manual requests, forecasts can be automatically triggered by these predefined upstream events
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {AUTOMATED_TRIGGER_TYPES.map((t) => (
              <span
                key={t}
                className="rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 text-xs font-medium text-cyan-900"
              >
                {t}
              </span>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
