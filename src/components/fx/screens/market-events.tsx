"use client";

import { WorkspacePage } from "../chrome";
import { Button, Callout, CellInput, Icon } from "../ui";
import { ExportButton, MONTHS, Matrix, MonthSelect, MatrixBar, matrixCard } from "./market-parts";

type Row = { label: string; name: string; aria: string; value: (i: number) => string; date?: boolean };

const ROWS: Row[] = [
  { label: "Event Name", name: "event-name", aria: "Event Name", value: (i) => `Event Name ${i + 1}` },
  { label: "Start Date", name: "start-date", aria: "Start Date", value: () => "2021-01-30", date: true },
  { label: "TTP", name: "ttp", aria: "Ttp", value: () => "12 Months" },
  { label: "Impact", name: "impact", aria: "Impact", value: () => "60 %" },
];
const NEW_ROW = "new-row";
const labels = [...ROWS.map((r) => r.label), NEW_ROW];

export function MarketEventsScreen({ id }: { id: string }) {
  return (
    <WorkspacePage id={id} slug="market-events">
      <div className={matrixCard}>
        <MatrixBar title="Market Event" titleId="events-title">
          <MonthSelect options={["2026 – 2033", "2026 – 2030", "2026 – 2028"]} />
          <ExportButton />
          <Button sm>
            <Icon name="plus" />
            Add New Category
          </Button>
        </MatrixBar>
        <Matrix
          caption="Market events by month"
          rows={labels}
          label={(ri) =>
            ri === ROWS.length ? <CellInput type="text" name="new-category" placeholder="Enter Category" aria-label="New category" /> : ROWS[ri].label
          }
          cell={(ri, ci) => {
            if (ri === ROWS.length)
              return <CellInput type="text" name={`new-value-${ci + 1}`} placeholder="Enter Value" aria-label={`New Value ${MONTHS[ci]}`} />;
            const r = ROWS[ri];
            const props = { name: `${r.name}-${ci + 1}`, defaultValue: r.value(ci), "aria-label": `${r.aria} ${MONTHS[ci]}` };
            return r.date ? (
              <div className="relative">
                <CellInput type="date" className="ps-8 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:m-0 [&::-webkit-calendar-picker-indicator]:size-auto [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0" {...props} />
                <Icon name="calendar-blue" className="pointer-events-none absolute inset-y-0 start-3 my-auto" />
              </div>
            ) : (
              <CellInput type="text" {...props} />
            );
          }}
        />
        <div className="px-4">
          <Callout icon="callout-archive" title="About Market Events" className="[&>div]:gap-0">
            Defines baseline physical packs and conversion factors essential for subsequent market tier calculations and manufacturing runs.
          </Callout>
        </div>
      </div>
    </WorkspacePage>
  );
}
