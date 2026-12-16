"use client";

import * as React from "react";
import { WorkspacePage } from "../chrome";
import { MethodSourceFields } from "../method-source";
import { DateInput } from "../form";
import { fmtDate } from "@/lib/display";
import { Badge, Button, Callout, CellInput, DataCard, Icon, PlainButton, td, th } from "../ui";
import { validateEvent, type MarketEvent } from "@/lib/forecast-rules";
import { DEFAULT_LAUNCH } from "@/lib/forecast-rules";
import { getFieldEdit } from "@/lib/edit-store";

// TODO: Probability is only collected. The probability-adjusted curve logic comes from the Sandoz users and is not applied to the curve yet.
const EMPTY: MarketEvent = { name: "", start: DEFAULT_LAUNCH, ttp: "12", impact: "", probability: "" };
const INITIAL: MarketEvent[] = [1, 2, 3].map((n) => ({ name: `Event ${n}`, start: DEFAULT_LAUNCH, ttp: "12", impact: "60", probability: "100" }));
const METHODS = ["Judgemental", "Analog event", "Market research"]; // TODO: confirm the methodology list with the Sandoz users

/** Editable row: used both to edit an existing event ("Update") and to add one ("Add"). */
function EditRow({ value, onChange, action, onSubmit, onCancel, errors }: { value: MarketEvent; onChange: (v: MarketEvent) => void; action: string; onSubmit: () => void; onCancel: () => void; errors: string[] }) {
  const set = (k: keyof MarketEvent) => (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...value, [k]: e.target.value });
  return (
    <>
      <tr>
        <td className="p-3 align-top"><CellInput aria-label="Event name" placeholder="Event name" value={value.name} onChange={set("name")} /></td>
        <td className="p-3 align-top"><DateInput name="start" label="Start date" value={value.start} onChange={(v) => onChange({ ...value, start: v })} /></td>
        <td className="p-3 align-top"><CellInput aria-label="Months to peak" type="number" min={0} value={value.ttp} onChange={set("ttp")} /></td>
        <td className="p-3 align-top"><CellInput aria-label="Impact (%)" type="number" step="any" value={value.impact} onChange={set("impact")} /></td>
        <td className="p-3 align-top"><CellInput aria-label="Probability (%)" type="number" min={0} max={100} step="any" value={value.probability} onChange={set("probability")} /></td>
        <td className="p-3 align-middle">
          <div className="flex gap-1">
            <Button sm onClick={onSubmit}>{action}</Button>
            <Button sm variant="secondary" onClick={onCancel}>Cancel</Button>
          </div>
        </td>
      </tr>
      {errors.length > 0 && <tr><td colSpan={6} role="alert" className="px-3 pb-2 text-[11px] text-danger-text">{errors.join(" ")}</td></tr>}
    </>
  );
}

export function MarketEventsScreen({ id }: { id: string }) {
  const [events, setEvents] = React.useState(INITIAL);
  const [editing, setEditing] = React.useState<number | null>(null); // index, or -1 for a new event
  const [draft, setDraft] = React.useState<MarketEvent>(EMPTY);
  const [errors, setErrors] = React.useState<string[]>([]);

  const submit = () => {
    const errs = validateEvent(draft, getFieldEdit("sandoz-launch-date")?.value ?? DEFAULT_LAUNCH);
    setErrors(errs);
    if (errs.length) return;
    setEvents(editing === -1 ? [...events, draft] : events.map((x, j) => (j === editing ? draft : x)));
    setEditing(null);
  };
  const open = (i: number, e: MarketEvent) => { setEditing(i); setDraft(e); setErrors([]); };
  const editRow = <EditRow value={draft} onChange={setDraft} action={editing === -1 ? "Add" : "Update"} onSubmit={submit} onCancel={() => setEditing(null)} errors={errors} />;

  return (
    <WorkspacePage id={id} slug="market-events">
      <DataCard
        title={<>Market Events <Badge tone="count">{events.length} {events.length === 1 ? "event" : "events"}</Badge></>}
        actions={<Button sm disabled={editing === -1} onClick={() => open(-1, EMPTY)}><Icon name="plus" />Add New Event</Button>}
      >
        <table className="w-full min-w-160 border-collapse text-xs leading-4 text-ink-800">
          <caption className="sr-only">Market events</caption>
          <thead>
            <tr>
              <th scope="col" className={th}>Event Name</th>
              <th scope="col" className={th}>Start Date</th>
              <th scope="col" className={th}>TTP (Months to Peak)</th>
              <th scope="col" className={th}>Impact (%)</th>
              <th scope="col" className={th}>Probability (%)</th>
              <th scope="col" className={th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e, i) =>
              editing === i ? <React.Fragment key={i}>{editRow}</React.Fragment> : (
                <tr key={i}>
                  <td className={td}>{e.name}</td>
                  <td className={td}>{fmtDate(e.start)}</td>
                  <td className={td}>{e.ttp} months</td>
                  <td className={td}>{e.impact} %</td>
                  <td className={td}>{e.probability} %</td>
                  <td className={td}>
                    <div className="flex gap-1">
                      <PlainButton aria-label={`Edit ${e.name}`} onClick={() => open(i, e)}><Icon name="pencil" /></PlainButton>
                      <PlainButton aria-label={`Delete ${e.name}`} onClick={() => { setEvents(events.filter((_, j) => j !== i)); if (editing === i) setEditing(null); }}><Icon name="trash" /></PlainButton>
                    </div>
                  </td>
                </tr>
              ),
            )}
            {editing === -1 && editRow}
            {events.length === 0 && editing === null && <tr><td colSpan={6} className="p-4 text-center text-ink-500">No events. Use Add New Event.</td></tr>}
          </tbody>
        </table>
      </DataCard>
      <MethodSourceFields prefix="events" step="market-events" assumption="Market events" methodologies={METHODS} />
      <div className="px-4">
        <Callout icon="callout-archive" title="About Market Events" className="[&>div]:gap-0">
          Each row is one market event: its start date, time to peak (TTP), impact and probability. Probability is collected for now and is not yet applied to the curve.
        </Callout>
      </div>
    </WorkspacePage>
  );
}
