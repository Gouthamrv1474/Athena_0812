import { cn } from "@/lib/utils";

/** Sandoz wordmark. White on blue, or dark blue on white or sand (approved pairings). */
export function SandozLogo({ tone = "light", className }: { tone?: "light" | "dark"; className?: string }) {
  return (
    <span
      role="img"
      aria-label="Sandoz"
      className={cn("inline-block select-none font-semibold uppercase tracking-[0.34em]", tone === "light" ? "text-white" : "text-navy-900", className)}
    >
      Sandoz
    </span>
  );
}

/** Logo, divider and product name, as in the Sandoz guideline headers. */
export function SandozLockup({ tone = "light", subtitle }: { tone?: "light" | "dark"; subtitle?: string }) {
  return (
    <span className="flex items-center gap-3">
      <SandozLogo tone={tone} className="text-[15px]" />
      <span className={cn("h-7 w-px", tone === "light" ? "bg-white/40" : "bg-navy-900/25")} />
      <span className="leading-tight">
        <span className={cn("block text-sm font-semibold", tone === "light" ? "text-white" : "text-navy-900")}>Athena</span>
        {subtitle && <span className={cn("block text-[11px]", tone === "light" ? "text-navy-200" : "text-muted-foreground")}>{subtitle}</span>}
      </span>
    </span>
  );
}
