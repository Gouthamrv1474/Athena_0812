"use client";

import * as React from "react";
import { WorkspacePage } from "../chrome";
import { Button, Callout, CellInput, Icon } from "../ui";
import { ExportButton, Matrix, MatrixBar, matrixCard } from "./market-parts";

type Row = { label: string; name: string; value: (i: number) => string; date?: boolean };

// Each event is a column; its properties are the rows.
const ROWS: Row[] = [
  { label: "Event Name", name: "event-name", value: (i) => `Event Name ${i + 1}` },
  { label: "Start Date", name: "start-date", value: () => "2021-06-01", date: true },
  { label: "TTP (Months to Peak)", name: "ttp", value: () => "12 Months" },
  { label: "Impact", name: "impact", value: () => "60 %" },
];
const DATE_CLS = "ps-8 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:m-0 [&::-webkit-calendar-picker-indicator]:size-auto [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0";

export function MarketEventsScreen({ id }: { id: string }) {
  const [count, setCount] = React.useState(3);
  const events = Array.from({ length: count }, (_, i) => `Event ${i + 1}`);
  return (
    <WorkspacePage id={id} slug="market-events">
      <div className={matrixCard}>
        <MatrixBar title="Market Events" titleId="events-title">
          <ExportButton />
          <Button sm onClick={() => setCount((c) => c + 1)}>
            <Icon name="plus" />
            Add New Event
          </Button>
        </MatrixBar>
        <Matrix
          caption="Market events"
          months={events}
          rows={ROWS.map((r) => r.label)}
          cell={(ri, ci) => {
            const r = ROWS[ri];
            const props = { name: `${r.name}-${ci + 1}`, defaultValue: r.value(ci), "aria-label": `${r.label} ${events[ci]}` };
            return r.date ? (
              <div className="relative">
                <CellInput type="date" className={DATE_CLS} {...props} />
                <Icon name="calendar-blue" className="pointer-events-none absolute inset-y-0 start-3 my-auto" />
              </div>
            ) : (
              <CellInput type="text" {...props} />
            );
          }}
        />
        <div className="px-4">
          <Callout icon="callout-archive" title="About Market Events" className="[&>div]:gap-0">
            Each column is one market event. Its start date, time to peak (TTP) and impact are applied to the monthly forecast.
          </Callout>
        </div>
      </div>
    </WorkspacePage>
  );
}
