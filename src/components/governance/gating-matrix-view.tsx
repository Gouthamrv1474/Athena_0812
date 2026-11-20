import { Lock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { ACTOR_LABELS } from "@/lib/governance/engine";
import { PHASES } from "@/lib/governance/flow";
import { GENERAL_GATES, MATRIX_PHASES, gatingMatrix } from "@/lib/governance/gating-matrix";
import { cn } from "@/lib/utils";

const th = "px-3 py-2 text-left text-[11px] font-semibold text-muted-foreground";
const td = "px-3 py-2.5 align-top text-sm";

const RULES: [string, string][] = [
  ["Hidden", "The persona has no part in the action, so the control is not shown."],
  ["Read-only", "The persona is involved but it is not their turn. They see who holds the task and can read it."],
  ["Disabled with a reason", "It is their turn but something is missing. The control stays and the reason sits beside it."],
  ["Enabled", "Everything is in place. The screen says Ready to submit and what happens next."],
];

/** State and action matrix: which persona can act at each step, and what must be true before each action is enabled. */
export function GatingMatrixView() {
  const rows = gatingMatrix();
  return (
    <div className="space-y-6">
      <div className="max-w-3xl space-y-2">
        <h2 className="text-lg font-semibold text-navy-900">Who can act, and when</h2>
        <p className="text-sm text-muted-foreground">
          A step moves only when the right persona acts and its requirements are met. This table is generated from the same rules the application enforces, so it is always current.
        </p>
      </div>

      <Card>
        <CardContent className="grid gap-4 py-5 text-sm md:grid-cols-4">
          {RULES.map(([t, d]) => (
            <div key={t} className="space-y-1">
              <p className="font-semibold text-navy-900">{t}</p>
              <p className="text-xs text-muted-foreground">{d}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      {MATRIX_PHASES.map((ph) => (
        <section key={ph} aria-labelledby={`ph-${ph}`} className="space-y-2">
          <h3 id={`ph-${ph}`} className="text-sm font-semibold text-navy-900">{PHASES[ph].label}</h3>
          <div className="overflow-x-auto rounded-lg border bg-card">
            <table className="w-full min-w-[56rem]">
              <caption className="sr-only">{PHASES[ph].label}: who can act and the requirements for each action</caption>
              <thead className="border-b bg-muted/40">
                <tr>
                  <th scope="col" className={th}>Step</th>
                  <th scope="col" className={th}>Role that holds it</th>
                  <th scope="col" className={th}>Personas who can act</th>
                  <th scope="col" className={th}>Actions and what must be true first</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.filter((r) => r.phase === ph).map((r) => (
                  <tr key={r.stepId}>
                    <th scope="row" className={cn(td, "w-56 text-left font-medium text-navy-900")}>
                      {r.stepId} · {r.label}
                      {r.kind === "system" && <span className="block text-[11px] font-normal text-muted-foreground">Automatic</span>}
                      {r.kind === "optional" && <span className="block text-[11px] font-normal text-muted-foreground">Optional, case by case</span>}
                    </th>
                    <td className={cn(td, "w-52 text-muted-foreground")}>{r.role}</td>
                    <td className={cn(td, "w-64")}>
                      {r.who.length ? (
                        <ul className="flex flex-wrap gap-1">
                          {r.who.map((a) => <li key={a} className="rounded-full bg-navy-50 px-2 py-0.5 text-[11px] font-medium text-navy-800">{ACTOR_LABELS[a]}</li>)}
                        </ul>
                      ) : (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground"><Lock aria-hidden="true" className="size-3" /> No one acts; the system does</span>
                      )}
                    </td>
                    <td className={td}>
                      {r.actions.length === 0 ? (
                        <span className="text-xs text-muted-foreground">
                          {r.stepId === "A11" ? "Both sides confirm with a rationale, in either order" : r.stepId === "A12" ? "Confirmed together with A11" : "No action"}
                        </span>
                      ) : (
                        <ul className="space-y-2">
                          {r.actions.map((a) => {
                            const needs = [...a.needs, ...(a.noteLabel && !a.needs.some((n) => n.toLowerCase().includes(a.noteLabel!.toLowerCase())) ? [`${a.noteLabel} entered`] : [])];
                            return (
                              <li key={a.id}>
                                <p className={cn("text-sm font-medium", a.tone === "reject" ? "text-red-800" : "text-navy-900")}>{a.label}</p>
                                <p className="text-xs text-muted-foreground">{needs.length ? needs.join(" · ") : "No conditions"}</p>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      <section aria-labelledby="gates-general" className="space-y-2">
        <h3 id="gates-general" className="text-sm font-semibold text-navy-900">Gates outside a single step</h3>
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-[48rem]">
            <thead className="border-b bg-muted/40">
              <tr>
                <th scope="col" className={th}>Action</th>
                <th scope="col" className={th}>Who</th>
                <th scope="col" className={th}>When it is available</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {GENERAL_GATES.map((g) => (
                <tr key={g.action}>
                  <th scope="row" className={cn(td, "w-72 text-left font-medium text-navy-900")}>{g.action}</th>
                  <td className={cn(td, "w-72")}>{g.who}</td>
                  <td className={cn(td, "text-muted-foreground")}>{g.when}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Notice tone="info" title="Reasons are shown where the action is">
          When an action is blocked, the screen says why next to the control: whose turn it is, what is still missing, or which rule applies.
        </Notice>
      </section>
    </div>
  );
}
