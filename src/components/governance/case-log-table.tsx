"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useGovernance } from "./governance-store";
import { platformLabel, sourceLabel } from "@/lib/governance/project-profile";
import { formatDay } from "@/lib/governance/engine";
import { inputClass } from "@/components/forecast/section";

/** The SME "Before L-3 case log": one row per Region input request (criteria based). */
export function CaseLogTable({ forecastId }: { forecastId?: string }) {
  const { state, actor, closeCaseLog } = useGovernance();
  const rows = state.caseLog.filter((r) => !forecastId || r.forecastId === forecastId);
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [feedback, setFeedback] = React.useState("");
  const [impact, setImpact] = React.useState("");

  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground">No Region input requests logged for this forecast.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Case ID</TableHead>
            <TableHead>CCO Platform</TableHead>
            <TableHead>Product Source</TableHead>
            <TableHead>Product</TableHead>
            <TableHead>Region / Country</TableHead>
            <TableHead>Date shared</TableHead>
            <TableHead>Initiated by</TableHead>
            <TableHead>Feedback</TableHead>
            <TableHead>Impact on FC</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <React.Fragment key={r.id}>
              <TableRow>
                <TableCell className="font-medium">{r.id}</TableCell>
                <TableCell>{platformLabel(r.platform)}</TableCell>
                <TableCell>{sourceLabel(r.source)}</TableCell>
                <TableCell>{r.product}</TableCell>
                <TableCell>{r.region}</TableCell>
                <TableCell>{formatDay(r.dateShared)}</TableCell>
                <TableCell>{r.initiatedBy}</TableCell>
                <TableCell className="max-w-[220px] whitespace-normal text-xs">{r.feedback || "—"}</TableCell>
                <TableCell className="max-w-[180px] whitespace-normal text-xs">{r.impact || "—"}</TableCell>
                <TableCell>
                  {r.status === "WIP" ? (
                    (r.direct ? actor === "country" || actor === "country-colead" : actor === "region") ? (
                      <Button size="xs" onClick={() => setOpenId(openId === r.id ? null : r.id)}>Respond</Button>
                    ) : (
                      <Badge variant="outline">WIP</Badge>
                    )
                  ) : (
                    <Badge variant="secondary">Closed</Badge>
                  )}
                </TableCell>
              </TableRow>
              {openId === r.id && (
                <TableRow>
                  <TableCell colSpan={10} className="whitespace-normal bg-muted/40">
                    <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                      <label className="space-y-1 text-xs font-medium text-navy-800">
                        Feedback
                        <input className={inputClass} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Region's input on the assumption" />
                      </label>
                      <label className="space-y-1 text-xs font-medium text-navy-800">
                        Impact on FC
                        <input className={inputClass} value={impact} onChange={(e) => setImpact(e.target.value)} placeholder="e.g. Penetration curve ~2 pts lower" />
                      </label>
                      <Button
                        disabled={!feedback.trim()}
                        onClick={() => {
                          closeCaseLog(r.id, feedback, impact);
                          setOpenId(null);
                          setFeedback("");
                          setImpact("");
                        }}
                      >
                        Provide input &amp; close
                      </Button>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">Region Assumption Input / Editor has no approval role: this input goes to the CoE, it is not an approval. For markets without a regional structure (US, Canada) the Country responds directly to Global.</p>
                  </TableCell>
                </TableRow>
              )}
            </React.Fragment>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
