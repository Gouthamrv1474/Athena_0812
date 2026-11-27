"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Copy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FOLLOW_UPS, OPEN_QUERIES } from "@/lib/governance/open-queries";
import { useGovernance } from "./governance-store";

const Q8_OPTIONS = [
  { value: "lead", label: "Editor Lead only" },
  { value: "any", label: "Any Co-lead" },
];

function asText() {
  const queries = OPEN_QUERIES.map(
    (q) =>
      `${q.id} ${q.title}\n${q.question}\nSME answer: ${q.answer ?? ""}\nIn the demo: ${q.inDemo}`,
  ).join("\n\n");
  const follow = FOLLOW_UPS.map((f) => `${f.id} ${f.topic}\n${f.assumed}`).join("\n\n");
  return `${queries}\n\nAssumptions\n\n${follow}`;
}

export function OpenQueriesView() {
  const { state, setSetting } = useGovernance();
  const [copied, setCopied] = React.useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(asText());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-3xl text-sm text-muted-foreground">
          Each card shows a query from the workbook, the SME answer and how the demo applies it. Below the queries are the assumptions we followed where the workbook sheets differ.
        </p>
        <Button variant="outline" size="sm" onClick={copy}>
          {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy all as text"}
        </Button>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {OPEN_QUERIES.map((q) => (
          <Card key={q.id} className={"border-l-4 border-l-emerald-500"}>
            <CardContent className="space-y-2.5 px-5 py-1 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded px-1.5 py-0.5 text-xs font-bold bg-emerald-100 text-emerald-900`}>{q.id}</span>
                <h3 className="font-semibold text-navy-900">{q.title}</h3>
                <Badge variant="secondary" className="ml-auto">Answered</Badge>
              </div>
              <p className="text-muted-foreground">{q.question}</p>
              {q.answer && <p className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-2.5 text-xs"><span className="font-semibold text-emerald-900">SME answer:</span> {q.answer}</p>}
              <p className="rounded-lg bg-muted/50 p-2.5 text-xs"><span className="font-semibold text-navy-800">In the demo:</span> {q.inDemo}</p>
              {q.shownAt.length > 0 && <p className="text-xs text-muted-foreground">Shown on the flow at {q.shownAt.join(", ")}</p>}
              {q.setting === "q8" && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-muted-foreground">Try the other reading</span>
                  <div className="flex gap-1 rounded-lg bg-muted p-1">
                    {Q8_OPTIONS.map((o) => (
                      <button
                        key={o.value}
                        onClick={() => setSetting("q8", o.value as "lead" | "any")}
                        aria-pressed={state.settings.q8 === o.value}
                        className={`rounded-md px-2.5 py-1 font-medium transition-colors ${state.settings.q8 === o.value ? "bg-card text-navy-900 shadow-xs" : "text-muted-foreground hover:text-navy-700"}`}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="space-y-2">
        <h2 className="text-lg font-semibold text-navy-900">Assumptions</h2>
        <p className="max-w-3xl text-sm text-muted-foreground">The updated workbook changed the step list and parts of the flowchart; where the sheets and the chart differ, we followed the step list. Each assumption is stated here.</p>
        <div className="grid gap-3 lg:grid-cols-2">
          {FOLLOW_UPS.map((f) => (
            <Card key={f.id} className="border-l-4 border-l-navy-300">
              <CardContent className="space-y-2 px-5 py-1 text-sm">
                <div className="flex items-center gap-2"><span className="rounded bg-navy-100 px-1.5 py-0.5 text-xs font-bold text-navy-800">{f.id}</span><h3 className="font-semibold text-navy-900">{f.topic}</h3></div>
                <p className="rounded-lg bg-muted/50 p-2.5 text-xs">{f.assumed}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Also written up in <code>docs/governance-flow/open-queries.md</code>. <Link href="/governance" className="underline">Back to the work list</Link>
      </p>
    </div>
  );
}
