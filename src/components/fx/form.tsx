"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Icon } from "./ui";

/** Native-control look matching the app's shadcn Input. */
export const CONTROL =
  "h-9 w-full min-w-0 rounded-lg border border-input bg-card px-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground hover:border-ink-400 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

/** Label row (required star + source tag) above a control; `children` is the control. */
export function Field({
  id,
  label,
  source,
  required = true,
  className,
  children,
}: {
  id: string;
  label: React.ReactNode;
  source?: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const locked = source === "SANITY";
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs leading-4 font-bold text-ink-900">
          {label}
          {required && (
            <>
              {" "}
              <span aria-hidden className="text-req">*</span>
            </>
          )}
        </label>
        {source && <span className="text-[11px] leading-[16.5px] whitespace-nowrap text-ink-500">Source: {source}{locked && " (read-only)"}</span>}
      </div>
      {/* A SANITY value is kept in sync with SANITY, so it cannot be changed here. A disabled fieldset locks every control inside it. */}
      <div className="relative flex">
        {locked ? (
          <fieldset disabled title="Set in SANITY. It cannot be changed in Athena." className="m-0 flex w-full min-w-0 border-0 p-0 [&_input]:cursor-not-allowed [&_input]:bg-surface-sunken [&_select]:cursor-not-allowed [&_select]:bg-surface-sunken [&_summary]:cursor-not-allowed [&_summary]:bg-surface-sunken">
            {children}
          </fieldset>
        ) : (
          children
        )}
      </div>
    </div>
  );
}

export function TextInput({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <Input type="text" className={cn("h-9 bg-card text-sm", className)} {...props} />;
}

/** Read-only, verified field (sunken background + check icon). */
export function VerifiedInput({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <>
      <Input type="text" readOnly className={cn("h-9 cursor-default bg-surface-sunken pe-9", className)} {...props} />
      <Icon name="verified" alt="Verified" className="pointer-events-none absolute inset-y-0 end-3 my-auto" />
    </>
  );
}

export function SelectInput({
  options,
  className,
  ...props
}: Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "children"> & { options: readonly string[] }) {
  return (
    <>
      <select className={cn(CONTROL, "appearance-none truncate pe-8", className)} {...props}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <Icon name="chevron-down" className="pointer-events-none absolute inset-y-0 end-2 my-auto" />
    </>
  );
}

/** Dropdown of checkboxes (native <details>); submits one value per checked option under `name`. */
export function MultiSelect({ id, name, options, defaultValue = [] }: { id: string; name: string; options: readonly string[]; defaultValue?: string[] }) {
  const [sel, setSel] = React.useState<string[]>(defaultValue);
  const toggle = (o: string) => setSel((s) => (s.includes(o) ? s.filter((x) => x !== o) : [...s, o]));
  return (
    <details className="group relative w-full">
      <summary id={id} className={cn(CONTROL, "flex cursor-pointer list-none items-center truncate pe-8")}>
        {sel.length ? sel.join(", ") : <span className="text-muted-foreground">Select</span>}
      </summary>
      <Icon name="chevron-down" className="pointer-events-none absolute end-2 top-0 h-9 my-auto" />
      <div className="absolute z-10 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-input bg-card p-1 shadow-md">
        {options.map((o) => (
          <label key={o} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-surface-sunken">
            <input type="checkbox" name={name} value={o} checked={sel.includes(o)} onChange={() => toggle(o)} />
            {o}
          </label>
        ))}
      </div>
    </details>
  );
}

const MON =["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return `${d} - ${MON[+m - 1]} - ${y}`;
};

/** Shows "DD - Mon - YYYY"; a hidden native date input supplies the picker. */
export function DateInput({ id, name, defaultValue, required }: { id: string; name: string; defaultValue: string; required?: boolean }) {
  const [value, setValue] = React.useState(defaultValue);
  const native = React.useRef<HTMLInputElement>(null);
  const open = () => {
    try {
      native.current?.showPicker();
    } catch {
      native.current?.focus();
    }
  };
  return (
    <>
      <input
        id={id}
        type="text"
        readOnly
        value={fmt(value)}
        onClick={open}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            open();
          }
        }}
        className={cn(CONTROL, "cursor-pointer ps-10")}
      />
      <input
        ref={native}
        type="date"
        name={name}
        value={value}
        required={required}
        onChange={(e) => e.target.value && setValue(e.target.value)}
        tabIndex={-1}
        aria-hidden
        className="pointer-events-none absolute inset-0 size-full border-0 p-0 opacity-0"
      />
      <Icon name="calendar" className="pointer-events-none absolute inset-y-0 start-3.5 my-auto" />
    </>
  );
}
