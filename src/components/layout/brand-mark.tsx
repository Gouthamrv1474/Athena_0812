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

/** Athena product logo. "light" = white version for navy backgrounds, "dark" = full colour for light backgrounds. */
export function AthenaLogo({ tone = "light", className }: { tone?: "light" | "dark"; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={tone === "light" ? "/athena-logo-white.png" : "/athena-logo.png"} alt="Athena" className={cn("h-9 w-auto select-none", className)} />
  );
}

/** Sandoz logo above the Athena logo (stacked to fit the 256px sidebar), as in the Sandoz guideline headers. */
export function SandozLockup({ tone = "light", subtitle }: { tone?: "light" | "dark"; subtitle?: string }) {
  return (
    <span className="flex flex-col gap-2">
      <SandozLogo tone={tone} className="text-[13px]" />
      <span className={cn("h-px w-full", tone === "light" ? "bg-white/25" : "bg-navy-900/15")} />
      <AthenaLogo tone={tone} className="h-9 self-start" />
      {subtitle && <span className={cn("text-[11px] leading-none", tone === "light" ? "text-navy-200" : "text-muted-foreground")}>{subtitle}</span>}
    </span>
  );
}
