import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpenCheck } from "lucide-react";

const WORKING_DEFINITIONS = [
  { term: "A/R", definition: "Accountable and Responsible: owns the outcome and performs the activity." },
  { term: "A", definition: "Accountable: has final ownership of the outcome." },
  { term: "R", definition: "Responsible: performs or coordinates the activity." },
  { term: "C", definition: "Consulted: gives input before the activity is completed." },
  { term: "I", definition: "Informed: is told the outcome." },
];

const GLOSSARY = [
  { abbr: "ATHENA", full: "Forecasting platform. Drafts and intermediate files stay here" },
  { abbr: "SANITY", full: "Storage. Only final versions (Vn, Vn+1) are pushed here" },
  { abbr: "SoT", full: "Source of Truth: the latest final version (Vn, Vn+1), read-only" },
  { abbr: "CCO", full: "Commercial (Global). Its Platform holds the Forecast Owner role, except Region for regional Gx and AI BD projects" },
  { abbr: "CCO Platform", full: "Biosimilars, GLP-1, Generics and AI (Region is accountable for regional Gx and AI BD projects)" },
  { abbr: "Product Source", full: "In-house or BD" },
  { abbr: "IH", full: "In-house" },
  { abbr: "BD", full: "Business Development" },
  { abbr: "BD&L", full: "Business Development & Licensing" },
  { abbr: "Gx", full: "Generics" },
  { abbr: "AI", full: "Anti-infectives" },
  { abbr: "GLP-1", full: "Glucagon like peptide-1" },
  { abbr: "Bio", full: "Biosimilars" },
  { abbr: "CoE", full: "Center of Excellence" },
  { abbr: "Co-owners", full: "Assigned by the Forecast Owner, with the CoE, for primary and bulk up markets" },
  { abbr: "Requestors", full: "CCO Platform, Region, BD&L, Launch/Project Manager: raise forecast and update requests" },
  { abbr: "Assumption Reviewer", full: "Reviews and approves Region / Country input. Held by Global before L-3, by Region after L-3" },
  { abbr: "Region Input / Editor", full: "Gives regional input when Global asks (criteria based). No approval rights" },
  { abbr: "Handshake", full: "Global–Region handshake: Region confirms the consolidated view with rationale (after L-3)" },
  { abbr: "SME", full: "Subject matter expert, consulted if needed" },
  { abbr: "D-3 to D-1 / D+1", full: "Reminders before the country due date set by Region / escalation the day after" },
  { abbr: "FC", full: "Forecast" },
  { abbr: "PM", full: "Project Manager" },
  { abbr: "L-3", full: "3 years before first key-country launch" },
  { abbr: "Vn / Vn+1", full: "Current final version / the new version after an update" },
  { abbr: "V1", full: "First version, pushed to SANITY automatically once marked final" },
  { abbr: "LoE", full: "Loss of Exclusivity" },
  { abbr: "OoE", full: "Order of Entry" },
  { abbr: "TTP", full: "Time to Peak" },
  { abbr: "TPC", full: "Total cost to manufacture, package and distribute" },
  { abbr: "GTN", full: "Gross-to-net" },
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
            <CardDescription>Shared vocabulary used across every persona dashboard</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="grid gap-6 sm:grid-cols-2">
        <div>
          <p className="text-[11px] font-semibold text-muted-foreground">RACI terms</p>
          <dl className="mt-2 space-y-2">
            {WORKING_DEFINITIONS.map((d) => (
              <div key={d.term} className="flex gap-2.5 text-xs">
                <dt className="w-10 shrink-0 font-semibold text-navy-900">{d.term}</dt>
                <dd className="text-muted-foreground leading-relaxed">{d.definition}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <p className="text-[11px] font-semibold text-muted-foreground">Abbreviations</p>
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
