"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  Crown,
  Key,
  MapPin,
  Paperclip,
  Send,
  Store,
  Tag,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatTile } from "@/components/persona/stat-tile";
import { cn } from "@/lib/utils";

// Source: Oct 21, 2026 progress review — access flows top-down. The Forecast Owner
// assigns one Country Accountable per market; that person manages their own team's
// access rather than the Owner inviting every stakeholder individually.
const COUNTRY_ACCESS_TEAM = {
  countryAccountable: { name: "Claire Dupont", role: "Country Accountable (DE)" },
  members: [
    { name: "Lukas Meyer", role: "Market Access Inputter" },
    { name: "Sofia Keller", role: "Pricing & Tender SME" },
    { name: "Ben Hoffmann", role: "Reviewer (suggestions only)" },
  ],
};

const LOCAL_PRODUCTS = [
  {
    id: "sdz-ustekinumab",
    product: "SDZ-Ustekinumab",
    indication: "Plaque Psoriasis",
    centralBaseline: "$84M Net Sales (Germany)",
    centralDiscount: "35% Tender Discount",
    localDiscountProposal: "42% Tender Discount",
    retailChannelShare: "30%",
    hospitalChannelShare: "70%",
    status: "Proposal In Review by Region",
    evidenceAttached: "DE_AOK_Tender_Data_2026.pdf",
  },
  {
    id: "sdz-denosumab",
    product: "SDZ-Denosumab",
    indication: "Osteoporosis",
    centralBaseline: "$110M Net Sales (Germany)",
    centralDiscount: "40% Retail NSP Discount",
    localDiscountProposal: "40% (Aligned)",
    retailChannelShare: "85%",
    hospitalChannelShare: "15%",
    status: "Approved by Region",
    evidenceAttached: "GKV_Arzneimittel_Index.pdf",
  },
  {
    id: "sdz-aflibercept",
    product: "SDZ-Aflibercept",
    indication: "nAMD (Wet AMD)",
    centralBaseline: "$62M Net Sales (Germany)",
    centralDiscount: "28% Originator Discount",
    localDiscountProposal: "34% Discount (Earlier Comp)",
    retailChannelShare: "45%",
    hospitalChannelShare: "55%",
    status: "Drafting Market Adjustment",
    evidenceAttached: "Ophthalmology_KOL_Survey.pdf",
  },
];

export function CountryDashboard() {
  const [submitted, setSubmitted] = React.useState(false);
  const [selectedProduct, setSelectedProduct] = React.useState("sdz-aflibercept");
  const [channelInputs, setChannelInputs] = React.useState({
    tenderDiscount: "34",
    hospitalShare: "55",
    retailShare: "45",
    rationale: "German statutory health insurance (GKV) initiated early rebate tenders. Need adjusted net selling price to guarantee volume.",
  });

  return (
    <div className="space-y-6">
      {/* Country Operational KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          icon={Tag}
          accent="amber"
          label="Proposed Adjustments"
          value={submitted ? "4 Submitted" : "3 Submitted"}
          note="With documented market evidence"
        />
        <StatTile
          icon={Send}
          accent="navy"
          label="Awaiting Regional Sign-off"
          value={submitted ? "3 Proposals" : "2 Proposals"}
          note="In Western Europe regional queue"
        />
        <StatTile
          icon={Store}
          accent="emerald"
          label="Channel Inputs Maintained"
          value="9 Channels"
          note="Retail, Hospital & Tender active"
        />
        <StatTile
          icon={Paperclip}
          accent="indigo"
          label="Validation Evidence Dossiers"
          value="12 Files"
          note="Tender awards & pricing memos"
        />
      </div>

      {/* Main Country Feature: Local Market Intelligence & Channel Adjustment Console */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Adjustment Submission Form */}
        <Card data-tour-id="submission-form" className="border-border/80 shadow-xs lg:col-span-2">
          <CardHeader className="border-b border-border/60 pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex size-7 items-center justify-center rounded-lg bg-amber-100 text-amber-900">
                  <MapPin className="size-4" />
                </span>
                <CardTitle className="text-lg text-navy-900">
                  Propose Local Market &amp; Channel Adjustment (From L-3)
                </CardTitle>
              </div>
              <Badge variant="outline" className="border-amber-300 text-amber-900">
                Local Input Submission
              </Badge>
            </div>
            <CardDescription className="mt-1">
              Central forecast is the official starting point. Submit justified changes supported by market evidence for regional review.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-6 space-y-5">
            {/* Asset Selection */}
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Select Pipeline Asset (Germany Market)
              </label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {LOCAL_PRODUCTS.map((prod) => (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => setSelectedProduct(prod.id)}
                    className={cn(
                      "rounded-lg border p-3 text-left transition-all",
                      selectedProduct === prod.id
                        ? "border-amber-500 bg-amber-50/50 shadow-xs ring-1 ring-amber-400"
                        : "border-border hover:bg-muted/30"
                    )}
                  >
                    <p className="text-xs font-bold text-navy-900">{prod.product}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{prod.indication}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Channels Split */}
            <div className="grid grid-cols-2 gap-4 rounded-xl border border-border bg-muted/20 p-4">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-navy-900">
                  <Building2 className="size-3.5 text-navy-600" /> Hospital / Tender Split (%)
                </label>
                <input
                  type="text"
                  value={channelInputs.hospitalShare}
                  onChange={(e) => setChannelInputs({ ...channelInputs, hospitalShare: e.target.value })}
                  className="mt-1.5 h-8 w-full rounded-md border border-input bg-card px-3 text-xs font-medium"
                />
                <p className="text-[10px] text-muted-foreground mt-1">Direct hospital tender procurement</p>
              </div>
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-navy-900">
                  <Store className="size-3.5 text-navy-600" /> Retail Pharmacy Split (%)
                </label>
                <input
                  type="text"
                  value={channelInputs.retailShare}
                  onChange={(e) => setChannelInputs({ ...channelInputs, retailShare: e.target.value })}
                  className="mt-1.5 h-8 w-full rounded-md border border-input bg-card px-3 text-xs font-medium"
                />
                <p className="text-[10px] text-muted-foreground mt-1">Community pharmacy dispensation</p>
              </div>
            </div>

            {/* Price Discount Proposal */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-navy-900">
                <Tag className="size-3.5 text-amber-700" /> Proposed Net Selling Price (NSP) Discount (%)
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  type="text"
                  value={channelInputs.tenderDiscount}
                  onChange={(e) => setChannelInputs({ ...channelInputs, tenderDiscount: e.target.value })}
                  className="h-8 w-32 rounded-md border border-input bg-card px-3 text-xs font-medium"
                />
                <span className="text-xs text-muted-foreground">
                  (Central Baseline: 28% discount · Delta: +6% discount proposed)
                </span>
              </div>
            </div>

            {/* Evidence & Rationale */}
            <div>
              <label className="text-xs font-semibold text-navy-900">
                Documented Market Rationale (Required for Submission)
              </label>
              <textarea
                rows={2}
                value={channelInputs.rationale}
                onChange={(e) => setChannelInputs({ ...channelInputs, rationale: e.target.value })}
                className="mt-1.5 w-full rounded-md border border-input bg-card p-2.5 text-xs leading-relaxed"
              />
            </div>

            {/* Attachment */}
            <div className="flex items-center justify-between rounded-lg border border-dashed border-border p-3 text-xs">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Paperclip className="size-4 text-navy-600" />
                <span>Attached: <strong>DE_Hospital_Tender_2026_Evidence.pdf</strong> (1.4 MB)</span>
              </div>
              <button type="button" className="text-xs font-semibold text-navy-700 hover:underline">
                Replace File
              </button>
            </div>

            {/* Submit Action */}
            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] text-muted-foreground">
                Destination: Marcus Lindner (Western Europe Regional Review)
              </span>
              <button
                type="button"
                onClick={() => setSubmitted(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-navy-950 shadow-xs hover:bg-amber-400 transition-colors"
              >
                {submitted ? (
                  <>
                    <CheckCircle2 className="size-4 text-navy-950" /> Submitted for Regional Review
                  </>
                ) : (
                  <>
                    <Send className="size-3.5" /> Submit Country Adjustment
                  </>
                )}
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Local Portfolio Overview */}
        <Card className="border-border/80 shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="text-base text-navy-900">Germany Market Pipeline Status</CardTitle>
            <CardDescription>Active Local Forecasts</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {LOCAL_PRODUCTS.map((p) => (
              <div key={p.id} className="rounded-lg border p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between font-bold text-navy-900">
                  <span>{p.product}</span>
                  <Badge variant="secondary" className="text-[10px]">
                    {p.status}
                  </Badge>
                </div>
                <p className="text-muted-foreground text-[11px]">
                  Central Baseline: <strong className="text-foreground">{p.centralBaseline}</strong>
                </p>
                <div className="flex items-center justify-between border-t border-border/60 pt-1 text-[11px]">
                  <span className="text-muted-foreground">Local Proposal: {p.localDiscountProposal}</span>
                  <Link
                    href={`/forecast/${p.id}/demand-revenue`}
                    className="font-semibold text-gold-700 hover:underline"
                  >
                    View Model →
                  </Link>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Top-down access delegation — Oct 21, 2026 progress review */}
      <Card className="border-border/80 shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-amber-100 text-amber-900">
              <Key className="size-4" />
            </span>
            <div>
              <CardTitle className="text-base text-navy-900">Country Accountable &amp; Team Access</CardTitle>
              <CardDescription>
                Access flows top-down only: the Forecast Owner assigns one Country Accountable per market, who then
                manages their own team&apos;s access — country teams cannot self-request access to a forecast they
                don&apos;t know exists.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-stretch gap-3">
            <div className="flex min-w-56 items-center gap-2.5 rounded-lg border border-amber-300 bg-amber-50/60 p-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-white">
                <Crown className="size-4" />
              </span>
              <div>
                <p className="text-xs font-bold text-navy-900">{COUNTRY_ACCESS_TEAM.countryAccountable.name}</p>
                <p className="text-[11px] text-amber-900">{COUNTRY_ACCESS_TEAM.countryAccountable.role}</p>
                <p className="text-[10px] text-muted-foreground">Holds the only &quot;push to Region&quot; button</p>
              </div>
            </div>
            {COUNTRY_ACCESS_TEAM.members.map((m) => (
              <div key={m.name} className="flex min-w-48 items-center gap-2.5 rounded-lg border bg-card p-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-700 text-[10px] font-bold">
                  {m.name.split(" ").map((n) => n[0]).join("")}
                </span>
                <div>
                  <p className="text-xs font-semibold text-navy-900">{m.name}</p>
                  <p className="text-[11px] text-muted-foreground">{m.role}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">
            Role groups are Sandoz-owned (SANITY / HR hierarchy), not self-declared in Athena — the Country
            Accountable is simply the entry point the Owner grants access to.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
