"use client";

import { PersonaActionButton } from "./persona-action-button";
import { ForecastStatusBadge } from "./forecast-status-badge";
import type { InboxItem, LandingActionId, LandingColumnId, LandingPersonaId } from "@/lib/landing-config";

function cell(item: InboxItem, column: LandingColumnId) {
  if (column === "item") {
    return (
      <div>
        <p className="font-semibold text-navy-800">{item.name}</p>
        <p className="text-xs text-muted-foreground">{item.detail}</p>
      </div>
    );
  }
  if (column === "from") return <span className="text-navy-800">{item.from}</span>;
  if (column === "type") return <span className="text-navy-800">{item.type}</span>;
  if (column === "due") return <span className="text-navy-800">{item.due}</span>;
  if (column === "markets" || column === "country") return <span className="text-navy-800">{item.market}</span>;
  if (column === "submitted") return <span className="text-navy-800">{item.submittedOn}</span>;
  return <ForecastStatusBadge status={item.status} />;
}

export function ForecastRequestTable({
  persona,
  columns,
  items,
  onAction,
}: {
  persona: LandingPersonaId;
  columns: { id: LandingColumnId; label: string }[];
  items: InboxItem[];
  onAction: (item: InboxItem, action: LandingActionId) => void;
}) {
  if (items.length === 0) {
    return <p className="px-1 py-8 text-sm text-navy-700">No requests in this view.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-sm">
        <thead>
          <tr className="border-b border-navy-100 text-left text-xs font-medium text-muted-foreground">
            {columns.map((column) => (
              <th key={column.id} className="px-3 py-3 font-medium">{column.label}</th>
            ))}
            <th className="px-3 py-3 text-right font-medium"><span className="sr-only">Action</span></th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-b border-navy-50 last:border-0">
              {columns.map((column) => (
                <td key={column.id} className="px-3 py-4 align-middle">{cell(item, column.id)}</td>
              ))}
              <td className="px-3 py-4 text-right align-middle">
                {item.status === "assigned" && item.action === "accept-assign" ? (
                  <span className="text-xs font-semibold text-navy-700">Assigned</span>
                ) : (
                  <PersonaActionButton persona={persona} action={item.action} onAction={(action) => onAction(item, action)} />
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
