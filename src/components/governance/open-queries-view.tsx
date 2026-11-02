"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Copy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { OPEN_QUERIES, type OpenQuery } from "@/lib/governance/open-queries";
import { useGovernance } from "./governance-store";
import type { GovSettings } from "@/lib/governance/engine";

const TOGGLES: Record<NonNullable<OpenQuery["setting"]>, { key: keyof GovSettings; options: { value: string; label: string }[] }> = {
  q1: { key: "q1", options: [{ value: "owner", label: "Owner sets the window" }, { value: "fixed", label: "Fixed per archetype" }] },
  q5: { key: "q5", options: [{ value: "global", label: "Global decides (last say)" }, { value: "escalate", label: "Escalate" }] },
  q8: { key: "q8", options: [{ value: "lead", label: "Editor Lead only" }, { value: "any", label: "Any Co-lead" }] },
};

function asText() {
  return OPEN_QUERIES.map((q) => `${q.id} [${q.status}] ${q.title}\n${q.question}\nShown on flow at: ${q.shownAt.join(", ") || "—"}\nDemo assumes: ${q.demoDefault}`).join("\n\n");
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
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-3xl text-sm text-muted-foreground">
          Questions the SME workbook leaves open, kept apart from the flow so they can go back to the functional SMEs. Until they are answered, the demo runs end to end on the assumption shown on each card. Q1, Q5 and Q8 can be flipped live to show both readings.
        </p>
        <Button variant="outline" size="sm" onClick={copy}>
          {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy all as text"}
        </Button>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {OPEN_QUERIES.map((q) => {
          const toggle = q.setting ? TOGGLES[q.setting] : null;
          return (
            <Card key={q.id} className="border-l-4 border-l-yellow-400">
              <CardContent className="space-y-2.5 px-5 py-1 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-yellow-300 px-1.5 py-0.5 text-xs font-bold text-yellow-950">{q.id}</span>
                  <h3 className="font-semibold text-navy-900">{q.title}</h3>
                  <Badge variant="outline" className="ml-auto">{q.status}</Badge>
                </div>
                <p className="text-muted-foreground">{q.question}</p>
                <p className="text-xs text-muted-foreground">
                  {q.raisedBy}
                  {q.shownAt.length > 0 && <> · shown on flow at {q.shownAt.join(", ")}</>}
                </p>
                <p className="rounded-lg bg-muted/50 p-2.5 text-xs"><span className="font-semibold text-navy-800">Demo assumes:</span> {q.demoDefault}</p>
                {toggle && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold uppercase tracking-wider text-muted-foreground">Try the other reading</span>
                    <div className="flex gap-1 rounded-lg bg-muted p-1">
                      {toggle.options.map((o) => (
                        <button
                          key={o.value}
                          onClick={() => setSetting(toggle.key, o.value as never)}
                          aria-pressed={state.settings[toggle.key] === o.value}
                          className={`rounded-md px-2.5 py-1 font-medium transition-colors ${state.settings[toggle.key] === o.value ? "bg-card text-navy-900 shadow-xs" : "text-muted-foreground hover:text-navy-700"}`}
                        >
                          {o.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        Also written up in <code>docs/governance-flow/open-queries.md</code>. <Link href="/governance" className="underline">Back to flow explorer</Link>
      </p>
    </div>
  );
}
