import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  LIFECYCLE_ROWS,
  STAGE_LABELS,
  getPersona,
  type LifecycleEntry,
  type PersonaSlug,
  type Stage,
} from "@/lib/persona-data";

const STAGES: Stage[] = ["initial", "beforeL3", "fromL3"];

function EntryList({ entries, highlight }: { entries: LifecycleEntry[]; highlight?: PersonaSlug }) {
  if (entries.length === 0) {
    return <span className="text-xs text-muted-foreground">Not applicable</span>;
  }
  return (
    <div className="flex flex-col gap-1">
      {entries.map((e, i) => {
        const mine = e.slug === highlight;
        const label = e.slug === "system" ? "ATHENA" : getPersona(e.slug)?.shortLabel ?? e.slug;
        return (
          <span
            key={i}
            className={cn(
              "inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
              mine ? "bg-navy-500 text-white" : "bg-muted text-muted-foreground",
            )}
          >
            {!mine && <span className="font-semibold">{label}:</span>} {e.verb}
          </span>
        );
      })}
    </div>
  );
}

/** Responsibilities across the forecasting lifecycle, rendered as a table. Highlights one persona's cells when given. */
export function LifecycleTable({ highlight }: { highlight?: PersonaSlug }) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="pl-6">Activity</TableHead>
          {STAGES.map((s) => (
            <TableHead key={s}>{STAGE_LABELS[s]}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {LIFECYCLE_ROWS.map((row) => (
          <TableRow key={row.activity}>
            <TableCell className="pl-6 align-top font-medium text-navy-800">{row.activity}</TableCell>
            {STAGES.map((s) => (
              <TableCell key={s} className="align-top whitespace-normal">
                <EntryList entries={row[s]} highlight={highlight} />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
