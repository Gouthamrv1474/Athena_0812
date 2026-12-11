import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  LIFECYCLE_NOTES,
  LIFECYCLE_ROWS,
  STAGE_LABELS,
  getPersona,
  type LifecycleEntry,
  type Stage,
} from "@/lib/persona-data";

const STAGES: Stage[] = ["initial", "beforeL3", "afterL3"];

function EntryList({ entries }: { entries?: LifecycleEntry[] }) {
  if (!entries) return <span className="text-xs text-muted-foreground">Not applicable</span>;
  return (
    <div className="flex flex-col gap-1">
      {entries.map((e, i) => (
        <span key={i} className="inline-flex w-fit items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
          <span className="font-semibold">{getPersona(e.slug)?.shortLabel}:</span> {e.raci}
        </span>
      ))}
    </div>
  );
}

/** Responsibilities across the forecasting lifecycle (Forecast R&R RACI), rendered as one table. */
export function LifecycleTable() {
  return (
    <>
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
                  <EntryList entries={row[s]} />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="px-6 pt-3 text-xs text-muted-foreground">Notes: {LIFECYCLE_NOTES}</p>
    </>
  );
}
