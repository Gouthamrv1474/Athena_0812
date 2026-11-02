"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import {
  LANE_ORDER,
  ROLES,
  edgesOf,
  stepsOf,
  type FlowStep,
  type PhaseId,
  type RoleId,
} from "@/lib/governance/flow";

const LABEL_W = 176;
const COL_W = 168;
const BOX_W = 144;
const BOX_H = 62;
const LANE_H = 92;
const PAD_X = 16;

export type StepStatus = "done" | "current" | "todo";

type Props = {
  phase: PhaseId;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /** Lanes to emphasise (e.g. the roles the acting persona holds). Others are dimmed. */
  highlightRoles?: RoleId[];
  /** Per-step progress for a live case. */
  statusOf?: (stepId: string) => StepStatus | undefined;
};

function pos(step: FlowStep) {
  const lane = LANE_ORDER.indexOf(step.role);
  return { x: LABEL_W + PAD_X + step.col * COL_W, y: lane * LANE_H + (LANE_H - BOX_H) / 2 };
}

function pathFor(a: FlowStep, b: FlowStep, reject: boolean) {
  const pa = pos(a);
  const pb = pos(b);
  if (a.col === b.col) {
    const x = pa.x + BOX_W / 2;
    const down = pb.y > pa.y;
    return `M ${x} ${down ? pa.y + BOX_H : pa.y} V ${down ? pb.y : pb.y + BOX_H}`;
  }
  if (b.col > a.col && !reject) {
    const sx = pa.x + BOX_W;
    const sy = pa.y + BOX_H / 2;
    const tx = pb.x;
    const ty = pb.y + BOX_H / 2;
    if (sy === ty) return `M ${sx} ${sy} H ${tx}`;
    const mx = tx - 14;
    return `M ${sx} ${sy} H ${mx} V ${ty} H ${tx}`;
  }
  // Backward (reject → revise): out of the bottom of the source, under both, into the bottom of the target.
  const ax = pa.x + BOX_W / 2;
  const bx = pb.x + BOX_W / 2;
  const yMid = Math.max(pa.y, pb.y) + BOX_H + 12;
  return `M ${ax} ${pa.y + BOX_H} V ${yMid} H ${bx} V ${pb.y + BOX_H}`;
}

export function FlowDiagram({ phase, selectedId, onSelect, highlightRoles, statusOf }: Props) {
  const steps = stepsOf(phase);
  const edges = edgesOf(phase);
  const byId = Object.fromEntries(steps.map((s) => [s.id, s]));
  const maxCol = Math.max(...steps.map((s) => s.col));
  const width = LABEL_W + PAD_X * 2 + (maxCol + 1) * COL_W;
  const height = LANE_ORDER.length * LANE_H;
  const scroller = React.useRef<HTMLDivElement>(null);
  const currentId = steps.find((x) => statusOf?.(x.id) === "current")?.id;

  // Keep the live step in view as a case moves along a diagram wider than the screen.
  React.useEffect(() => {
    const box = scroller.current;
    const el = currentId ? box?.querySelector<HTMLElement>(`[data-step="${currentId}"]`) : null;
    if (box && el) box.scrollTo({ left: Math.max(0, el.offsetLeft - box.clientWidth / 2 + BOX_W / 2), behavior: "smooth" });
  }, [currentId, phase]);

  const dim = (role: RoleId) => highlightRoles && highlightRoles.length > 0 && !highlightRoles.includes(role);

  return (
    <div ref={scroller} className="overflow-x-auto rounded-xl border bg-card">
      <div className="relative" style={{ width, height }}>
        {/* Lanes */}
        {LANE_ORDER.map((role, i) => (
          <div
            key={role}
            className={cn("absolute left-0 right-0 flex border-b last:border-b-0 transition-opacity", dim(role) && "opacity-55")}
            style={{ top: i * LANE_H, height: LANE_H }}
          >
            <div
              className="flex shrink-0 flex-col justify-center px-3 text-white"
              style={{ width: LABEL_W, backgroundColor: ROLES[role].color, color: role === "sanity" || role === "country-coleads" || role === "region-input" ? "#1f2937" : "#fff" }}
            >
              <p className="text-[11px] font-semibold leading-tight">{ROLES[role].short}</p>
              <p className="mt-0.5 text-[9px] leading-tight opacity-85">{ROLES[role].heldBy[phase]}</p>
            </div>
            <div className="flex-1" style={{ backgroundColor: `${ROLES[role].color}14` }} />
          </div>
        ))}

        {/* Edges */}
        <svg className="pointer-events-none absolute inset-0" width={width} height={height} aria-hidden>
          <defs>
            <marker id={`arrow-${phase}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#475569" />
            </marker>
          </defs>
          {edges.map((e, i) => {
            const a = byId[e.from];
            const b = byId[e.to];
            if (!a || !b) return null;
            return (
              <path
                key={i}
                d={pathFor(a, b, e.style === "reject")}
                fill="none"
                stroke="#475569"
                strokeWidth={1.4}
                strokeDasharray={e.style === "solid" ? undefined : "5 4"}
                markerEnd={`url(#arrow-${phase})`}
                markerStart={e.twoWay ? `url(#arrow-${phase})` : undefined}
              />
            );
          })}
        </svg>

        {/* Steps */}
        {steps.map((s) => {
          const p = pos(s);
          const status = statusOf?.(s.id);
          const selected = selectedId === s.id;
          const isOptional = s.kind === "optional";
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelect?.(s.id)}
              aria-pressed={selected}
              data-step={s.id}
              title={`${s.id} · ${s.label}`}
              className={cn(
                "absolute flex flex-col justify-center rounded-lg border px-2 py-1 text-left shadow-xs transition-all hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500",
                isOptional ? "border-dashed border-slate-400 bg-white text-slate-700" : "border-transparent text-white",
                s.kind === "event" && "border-teal-600 bg-teal-50 text-teal-900",
                s.kind === "system" && "bg-slate-300 text-slate-800",
                dim(s.role) && "opacity-55",
                status === "done" && "opacity-70",
                status === "current" && "ring-2 ring-gold-500 ring-offset-2",
                selected && "outline-2 outline-offset-2 outline-navy-500",
              )}
              style={{
                left: p.x,
                top: p.y,
                width: BOX_W,
                height: BOX_H,
                ...(isOptional || s.kind === "event" || s.kind === "system" ? {} : { backgroundColor: ROLES[s.role].color, color: s.role === "country-coleads" || s.role === "region-input" ? "#1f2937" : "#fff" }),
              }}
            >
              <span className="flex items-center gap-1 text-[10px] font-bold opacity-90">
                [{s.id}]
                {s.kind === "decision" && <span className="rounded bg-white/25 px-1 text-[9px]">decision</span>}
                {s.openQuery && <span className="rounded bg-yellow-300 px-1 text-[9px] font-semibold text-yellow-950">{s.openQuery}</span>}
                {status === "done" && <span className="ml-auto text-[10px]">✓</span>}
              </span>
              <span className="line-clamp-2 text-[11px] font-medium leading-tight">{s.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function FlowLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] text-muted-foreground">
      <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-5 rounded border border-dashed border-slate-400 bg-white" /> Case by case / optional</span>
      <span className="flex items-center gap-1.5"><span className="inline-block w-6 border-t-2 border-dashed border-slate-500" /> Revise / role link</span>
      <span className="flex items-center gap-1.5"><span className="rounded bg-yellow-300 px-1 text-[9px] font-semibold text-yellow-950">Qn</span> Open query (see Open queries)</span>
      <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-5 rounded bg-slate-300" /> SANITY: final versions only</span>
      <span className="flex items-center gap-1.5"><span className="inline-block size-3 rounded-full ring-2 ring-gold-500" /> Current step</span>
    </div>
  );
}
