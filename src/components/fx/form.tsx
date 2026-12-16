"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Icon } from "./ui";
import { fmtDate } from "@/lib/display";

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
      </div>
      <div className="relative flex">{children}</div>
    </div>
  );
}

export function TextInput({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <Input type="text" className={cn("h-9 bg-card text-sm", className)} {...props} />;
}

/** Verified field (check icon); editable. */
export function VerifiedInput({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <>
      <Input type="text" className={cn("h-9 bg-card pe-9", className)} {...props} />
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

/**
 * Dropdown of checkboxes (native <details>); submits one value per checked option under `name`.
 * With `allowCustom` the user can type a new option and add it (it is selected straight away).
 * `onChange` gets the selection after every change, including a typed addition.
 */
export function MultiSelect({ id, name, options, defaultValue = [], allowCustom, onChange }: { id: string; name: string; options: readonly string[]; defaultValue?: string[]; allowCustom?: boolean; onChange?: (selected: string[]) => void }) {
  const [sel, setSel] = React.useState<string[]>(defaultValue);
  // Selected values that are not in the list (typed earlier, or restored) stay available.
  const [extra, setExtra] = React.useState<string[]>(() => defaultValue.filter((v) => !options.includes(v)));
  const [draft, setDraft] = React.useState("");
  const [adding, setAdding] = React.useState(false); // custom-entry row stays hidden until "Other" is clicked
  const all = [...options, ...extra];
  const commit = (next: string[]) => { setSel(next); onChange?.(next); };
  const toggle = (o: string) => commit(sel.includes(o) ? sel.filter((x) => x !== o) : [...sel, o]);
  const add = () => {
    const v = draft.trim().replace(/,/g, " ");
    if (!v) return;
    const known = all.find((o) => o.toLowerCase() === v.toLowerCase());
    if (!known) setExtra((e) => [...e, v]);
    if (!sel.includes(known ?? v)) commit([...sel, known ?? v]);
    setDraft("");
    setAdding(false);
  };
  return (
    <details className="group relative w-full" onToggle={(e) => { if (!e.currentTarget.open) { setAdding(false); setDraft(""); } }}>
      <summary id={id} className={cn(CONTROL, "flex cursor-pointer list-none items-center truncate pe-10")}>
        {sel.length ? sel.join(", ") : <span className="text-muted-foreground">Select</span>}
      </summary>
      {/* Tinted chevron zone so the field reads as a dropdown; flips when open. */}
      <span className="pointer-events-none absolute end-0 top-0 flex h-9 w-9 items-center justify-center rounded-e-lg border-s border-input bg-surface-sunken group-open:[&>img]:rotate-180">
        <Icon name="chevron-down" className="size-[18px]" />
      </span>
      <div className="absolute z-10 mt-1 max-h-64 w-full overflow-auto rounded-lg border border-input bg-card p-1 shadow-md">
        {all.map((o) => (
          <label key={o} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-surface-sunken">
            <input type="checkbox" name={name} value={o} checked={sel.includes(o)} onChange={() => toggle(o)} />
            {o}
          </label>
        ))}
        {allowCustom && !adding && (
          <button type="button" onClick={() => setAdding(true)} className="sticky bottom-0 w-full border-t border-line-200 bg-card px-2 py-1.5 text-start text-sm font-medium text-brand-600 hover:bg-surface-sunken">
            + Other (add new)
          </button>
        )}
        {allowCustom && adding && (
          <div className="sticky bottom-0 flex gap-1 border-t border-line-200 bg-card p-1.5">
            <input
              autoFocus
              type="text"
              value={draft}
              aria-label={`Add a new option to ${name}`}
              placeholder="Type to add new"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
              className="h-8 min-w-0 flex-1 rounded-md border border-input bg-card px-2 text-sm"
            />
            <button type="button" onClick={add} className="rounded-md bg-brand-600 px-3 text-xs font-semibold text-white">Add</button>
          </div>
        )}
      </div>
    </details>
  );
}

/** Shows "DD-MM-YYYY"; a hidden native date input supplies the picker and the ISO value. Controlled if `value` is given. */
export function DateInput({ id, name, defaultValue = "", value: controlled, onChange, required, label, className, inputRef }: {
  id?: string; name: string; defaultValue?: string; value?: string; onChange?: (iso: string) => void; required?: boolean; label?: string; className?: string; inputRef?: React.Ref<HTMLInputElement>;
}) {
  const [own, setOwn] = React.useState(defaultValue);
  const value = controlled ?? own;
  const setValue = (v: string) => { setOwn(v); onChange?.(v); };
  const native = React.useRef<HTMLInputElement | null>(null);
  const open = () => {
    try {
      native.current?.showPicker();
    } catch {
      native.current?.focus();
    }
  };
  const setRefs = (el: HTMLInputElement | null) => {
    native.current = el;
    if (typeof inputRef === "function") inputRef(el);
    else if (inputRef) (inputRef as React.MutableRefObject<HTMLInputElement | null>).current = el;
  };
  return (
    <div className="relative">
      <input
        id={id}
        type="text"
        readOnly
        aria-label={label}
        value={fmtDate(value)}
        onClick={open}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            open();
          }
        }}
        className={cn(CONTROL, "cursor-pointer ps-10", className)}
      />
      <input
        ref={setRefs}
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
    </div>
  );
}
