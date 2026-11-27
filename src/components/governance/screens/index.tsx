"use client";

import * as React from "react";
import { CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { GovCase } from "@/lib/governance/engine";
import { formatDay } from "@/lib/governance/engine";
import { PHASES } from "@/lib/governance/flow";
import {
  BaselineScreen,
  ConfirmAsIsScreen,
  ConsolidationScreen,
  HandshakeScreen,
  CountryEditScreen,
  NotifyOutcomeScreen,
  RegionalReviewScreen,
  CountryInputDecisionScreen,
  RequestScreen,
  ReviewScreen,
  SmeInputsScreen,
  UpdateDecisionScreen,
} from "./after";
import {
  AssessGapsScreen,
  AssignRolesScreen,
  CreateRequestScreen,
  GenerateScreen,
  ModelQaScreen,
  OwnerDecisionScreen,
  OwnerReviewScreen,
  ReceiptScreen,
  UpdateForecastScreen,
} from "./initial-before";

/** The working screen for the case's current step. Every flow step has its own screen. */
export function TaskScreen({ c }: { c: GovCase }) {
  switch (c.stepId) {
    case "I1": return <CreateRequestScreen c={c} />;
    case "I2": return <AssignRolesScreen c={c} />;
    case "I3": return <AssessGapsScreen c={c} />;
    case "I4": return <GenerateScreen c={c} />;
    case "I5": return <OwnerReviewScreen c={c} stepId="I5" />;
    case "I6": return <OwnerDecisionScreen c={c} stepId="I6" />;
    case "I7": return <ReceiptScreen c={c} stepId="I7" />;
    case "B1": return <RequestScreen c={c} stepId="B1" />;
    case "B2": return <UpdateDecisionScreen c={c} stepId="B2" requestStep="B1" />;
    case "B3": return <ConfirmAsIsScreen c={c} stepId="B3" />;
    case "B4": return <UpdateForecastScreen c={c} />;
    case "B5": return <ModelQaScreen c={c} />;
    case "B6": return <OwnerReviewScreen c={c} stepId="B6" />;
    case "B7": return <OwnerDecisionScreen c={c} stepId="B7" />;
    case "B8": return <ReceiptScreen c={c} stepId="B8" />;
    case "A1": return <RequestScreen c={c} stepId="A1" />;
    case "A2": return <UpdateDecisionScreen c={c} stepId="A2" requestStep="A1" />;
    case "A3": return <ConfirmAsIsScreen c={c} stepId="A3" />;
    case "A4": return <BaselineScreen c={c} />;
    case "A5": return <RegionalReviewScreen c={c} />;
    case "A6": return <CountryInputDecisionScreen c={c} />;
    case "A7": return <SmeInputsScreen c={c} />;
    case "A8": return <CountryEditScreen c={c} />;
    case "A9": return <ReviewScreen c={c} />;
    case "A10": return <ConsolidationScreen c={c} />;
    case "A11": return <HandshakeScreen c={c} />;
    case "A12a": return <ReceiptScreen c={c} stepId="A12a" />;
    case "A13": return <NotifyOutcomeScreen c={c} />;
    default: return null;
  }
}

/** Shown between cycles: what the last cycle produced. */
export function CycleCompleteCard({ c }: { c: GovCase }) {
  const v = c.versions[c.versions.length - 1];
  return (
    <Card>
      <CardContent className="flex items-start gap-3 py-5">
        <CheckCircle2 className="mt-0.5 size-5 text-emerald-600" />
        <div className="text-sm">
          <p className="font-semibold text-navy-900">No task in progress</p>
          <p className="mt-1 text-muted-foreground">
            {v ? <>The latest cycle ended with <b>V{v.n}</b> as the Source of Truth (2031 net sales ${v.netSales.toFixed(1)}M, pushed {formatDay(v.day)}). </> : "The forecast has no version in SANITY yet. "}
            Updates are requested yearly or on events; the next cycle starts at {c.lifecycle === "afterL3" ? "A1" : "B1"} ({PHASES[c.lifecycle].short}).
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
