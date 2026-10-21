import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpenCheck } from "lucide-react";

// Source: Roles & Responsibilities guide, Section 6 "Working definitions" & Section 7 "Glossary"
const WORKING_DEFINITIONS = [
  { term: "Accountable", definition: "The role with final ownership of the business outcome." },
  { term: "Responsible", definition: "The role that performs or coordinates the activity." },
  { term: "Contributor", definition: "Provides information, evidence or specialist input but does not own the final decision." },
  { term: "Reviewer", definition: "Challenges, validates or assesses the output before approval." },
  { term: "Approver", definition: "Has formal authority to accept, reject or return an item within its delegated scope." },
];

const GLOSSARY = [
  { abbr: "IH", full: "In-House" },
  { abbr: "BD", full: "Business Development" },
  { abbr: "Gx", full: "Generics" },
  { abbr: "AI", full: "Anti-infectives" },
  { abbr: "GLP-1", full: "Glucagon like peptide-1" },
  { abbr: "Bio", full: "Biosimilars" },
  { abbr: "CoE", full: "Center of Excellence" },
  { abbr: "FC", full: "Forecast" },
  { abbr: "PM", full: "Project Management" },
  { abbr: "LM", full: "Launch Management" },
  { abbr: "L-3", full: "3 years before first key-country launch" },
  { abbr: "IBP", full: "Integrated Business Planning" },
];

export function RaciLegend() {
  return (
    <Card className="border-border/80 shadow-xs">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-lg bg-navy-100 text-navy-800">
            <BookOpenCheck className="size-4" />
          </span>
          <div>
            <CardTitle className="text-base text-navy-900">Working Definitions &amp; Glossary</CardTitle>
            <CardDescription>Roles &amp; Responsibilities guide, Sections 6 &amp; 7 — shared vocabulary used across every persona dashboard</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="grid gap-6 sm:grid-cols-2">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Decision-right terms</p>
          <dl className="mt-2 space-y-2">
            {WORKING_DEFINITIONS.map((d) => (
              <div key={d.term} className="flex gap-2.5 text-xs">
                <dt className="w-24 shrink-0 font-semibold text-navy-900">{d.term}</dt>
                <dd className="text-muted-foreground leading-relaxed">{d.definition}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Abbreviations</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {GLOSSARY.map((g) => (
              <span
                key={g.abbr}
                title={g.full}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2.5 py-1 text-[11px] text-foreground"
              >
                <strong className="font-semibold text-navy-900">{g.abbr}</strong>
                <span className="text-muted-foreground">{g.full}</span>
              </span>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
