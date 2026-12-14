import * as React from "react";
import { cn } from "@/lib/utils";
import { Button as ShadButton, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card as ShadCard } from "@/components/ui/card";

/** Static SVG from /public/figma/icons (the Figma export). Decorative unless `alt` is given. */
export function Icon({ name, alt = "", className }: { name: string; alt?: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/figma/icons/${name}.svg`} alt={alt} className={className} />;
}

const VARIANT = { primary: "default", secondary: "outline", tonal: "secondary", prev: "secondary", dark: "default", ghost: "ghost" } as const;

export type ButtonVariant = keyof typeof VARIANT;

/** Class string for non-button elements (e.g. <Link>) — the app's shadcn button styles. */
export function buttonClass(variant: ButtonVariant = "primary", sm = false) {
  return buttonVariants({ variant: VARIANT[variant], size: sm ? "sm" : "lg" });
}

/** The app's shadcn Button; Figma variant names map onto its variants. */
export function Button({
  variant = "primary",
  sm,
  className,
  type = "button",
  ...props
}: Omit<React.ComponentProps<typeof ShadButton>, "variant" | "size"> & { variant?: ButtonVariant; sm?: boolean }) {
  return <ShadButton type={type} variant={VARIANT[variant]} size={sm ? "sm" : "lg"} className={cn("px-4", className)} {...props} />;
}

export function IconButton({ className, type = "button", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={cn("inline-flex size-8 items-center justify-center rounded-full border border-line-300 bg-white text-ink-500 shadow-fx-xs hover:bg-surface-hover", className)}
      {...props}
    />
  );
}

/** Borderless 32px square icon button (table row actions, dialog close). */
export function PlainButton({ className, type = "button", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} className={cn("inline-flex size-8 items-center justify-center rounded-fx-sm hover:bg-surface-hover", className)} {...props} />;
}

export function Card({ className, ...props }: React.ComponentProps<"section">) {
  return <ShadCard {...(props as object)} className={cn("px-8 py-8", className)} />;
}

export function Pill({ children }: { children: React.ReactNode }) {
  return (
    <p className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-fx-md bg-brand-100 px-3 py-1.5 text-xs leading-4 font-medium text-brand-600">
      <Icon name="pill-info" />
      <span>{children}</span>
    </p>
  );
}

export function RequiredPill() {
  return (
    <Pill>
      Fields marked with <span className="text-req">*</span> are mandatory
    </Pill>
  );
}

/** Set by the Results page: step screens render read-only and without guidance (callouts, selectors). */
export const ReadOnlyContext = React.createContext(false);

export function Callout({ icon, title, children, className }: { icon: string; title: string; children: React.ReactNode; className?: string }) {
  if (React.useContext(ReadOnlyContext)) return null;
  return (
    <aside className={cn("flex items-center gap-3.5 rounded-fx-lg border border-brand-border bg-brand-50 px-[17px] pb-[17px] pt-[25px]", className)}>
      <span className="flex size-9 flex-none items-center justify-center">
        <Icon name={icon} />
      </span>
      <div className="flex flex-col gap-2">
        <h2 className="text-xs leading-4 font-bold text-brand-800">{title}</h2>
        <p className="text-xs leading-[19.5px] text-ink-600">{children}</p>
      </div>
    </aside>
  );
}

const BADGE = {
  default: "border-brand-border bg-brand-25 text-brand-500",
  count: "border-transparent bg-brand-100 text-brand-600",
  success: "border-success-border bg-success-bg text-success-700",
} as const;

export function Badge({
  tone = "default",
  dot,
  lg,
  className,
  children,
}: {
  tone?: keyof typeof BADGE;
  dot?: boolean;
  lg?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] leading-[10px] font-semibold",
        lg && "px-3 py-1.5 text-xs leading-4 font-medium",
        BADGE[tone],
        className,
      )}
    >
      {dot && <span className={cn("size-1.5 rounded-full bg-current", tone === "success" && "bg-success-500")} />}
      {children}
    </span>
  );
}

export function Tag({ plain, children }: { plain?: boolean; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-block rounded-fx-sm border border-line-200 px-2 py-1 text-[11px] leading-4",
        plain ? "bg-surface-sunken font-normal text-ink-500" : "bg-surface-hover font-semibold text-ink-600 ",
      )}
    >
      {children}
    </span>
  );
}

export function Chip({ children, onRemove, label }: { children: React.ReactNode; onRemove?: () => void; label?: string }) {
  return (
    <li className="inline-flex items-center gap-2 rounded-full border border-brand-border bg-brand-25 px-3 py-1 text-xs leading-5 font-medium text-brand-500">
      <span className="size-1.5 rounded-full bg-current" />
      {children}
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label={label} className="inline-flex">
          <Icon name="x" />
        </button>
      )}
    </li>
  );
}

/** Warning-tinted inline-edit cell input. */
export function CellInput({ className, ...props }: React.ComponentProps<"input">) {
  return <Input className={cn("h-8 border-warning-border bg-warning-bg px-3 text-xs md:text-xs", className)} {...props} />;
}

export function CellTextarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn("h-20 w-full resize-none rounded-fx-sm border border-warning-border bg-warning-bg px-3 py-2 text-xs leading-4 text-ink-900 placeholder:text-placeholder", className)}
      {...props}
    />
  );
}

/** Card with a toolbar header and a horizontally scrolling body (the Figma "data card"). */
export function DataCard({ title, actions, children }: { title: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-fx-lg border border-line-200 bg-white shadow-fx-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-sunken px-5 py-3.5">
        <h2 className="flex items-center gap-3 text-xs leading-4 font-bold text-ink-900">{title}</h2>
        {actions && <div className="flex gap-2">{actions}</div>}
      </div>
      <div className="overflow-x-auto">{children}</div>
    </section>
  );
}

/** Table cell class strings shared by the data tables. */
export const th = "border-y border-line-200 bg-surface-sunken px-4 py-3 text-start text-[11px] leading-4 font-bold text-ink-500 ";
export const td = "border-b border-surface-hover p-4 align-middle";
