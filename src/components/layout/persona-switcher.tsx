"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, ChevronDown, ClipboardCheck, UserCircle2 } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useLandingPersona } from "@/components/dashboard/landing-persona";
import { landingPersonaFromSlug } from "@/lib/landing-config";
import { PERSONAS, getPersona, type PersonaSlug } from "@/lib/persona-data";
import { cn } from "@/lib/utils";
import { useGovernance } from "@/components/governance/governance-store";
import type { ActorId } from "@/lib/governance/flow";
import { REVIEWER_ROLE, useReviewIdentity } from "@/lib/review-identity";

export function PersonaSwitcher() {
  const pathname = usePathname();
  const reviewIdentity = useReviewIdentity();
  const router = useRouter();
  const { setPersonaId, config: landingConfig } = useLandingPersona();
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  // Determine current active persona based on route if on a persona dashboard, default to fc-coe for general platform view
  const { actor, setActor } = useGovernance();
  const onGovernance = pathname.startsWith("/governance");
  const personaMatch = pathname.match(/\/persona\/([a-z-]+)/);
  const governanceSlug = (actor === "country-colead" ? "country" : actor) as PersonaSlug;
  const onHome = pathname === "/";
  const activeSlug = (onHome ? landingConfig.personaSlug : personaMatch ? personaMatch[1] : onGovernance ? governanceSlug : "fc-coe") as PersonaSlug;
  const isReviewer = pathname.startsWith("/review");
  const persona = getPersona(activeSlug) || PERSONAS[1];
  const currentPersona = isReviewer ? {
    ...persona,
    shortLabel: reviewIdentity.role,
    representativeUser: { name: reviewIdentity.name, initials: reviewIdentity.name.split(" ").map((part) => part[0]).join("").slice(0, 2), title: reviewIdentity.title },
  } : persona;

  // Close dropdown on click outside
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  const handleSelectPersona = (slug: PersonaSlug) => {
    setOpen(false);
    const landingPersona = landingPersonaFromSlug(slug);
    if (onHome && landingPersona) {
      setPersonaId(landingPersona);
      return;
    }
    // On the governance pages the switcher changes who you are acting as, without leaving the page.
    if (onGovernance) setActor((slug === "region-input" ? "region" : slug) as ActorId);
    else router.push(`/persona/${slug}`);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Switch persona for demo"
        className={cn(
          "flex items-center gap-2.5 rounded-full border border-border/80 bg-card/90 py-1 pl-1 pr-3 text-left shadow-xs transition-all hover:border-gold-400 hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500/40",
          open && "border-gold-500 ring-2 ring-gold-500/20"
        )}
      >
        <Avatar className="size-8 ring-1 ring-border">
          <AvatarFallback className="bg-navy-800 text-xs font-semibold text-gold-300">
            {currentPersona.representativeUser.initials}
          </AvatarFallback>
        </Avatar>
        <div className="text-left">
          <div className="flex items-center gap-1.5 leading-none">
            <span className="text-xs font-semibold text-navy-900">
              {currentPersona.representativeUser.name}
            </span>
            <span className="rounded bg-navy-100 px-1 py-0.5 text-[10px] font-medium text-navy-700">
              {onHome ? landingConfig.roleLabel : currentPersona.shortLabel}
            </span>
          </div>
          <p className="mt-0.5 max-w-[130px] truncate text-[11px] text-muted-foreground">
            {currentPersona.representativeUser.title.split(",")[0]}
          </p>
        </div>
        <ChevronDown className={cn("size-3.5 text-muted-foreground transition-transform duration-200", open && "rotate-180")} />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-80 rounded-xl border border-border/80 bg-popover/98 p-2 shadow-xl backdrop-blur-md animate-in fade-in-0 zoom-in-95"
        >
          <div className="border-b border-border/60 px-3 py-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-muted-foreground">
                Demo Persona Switcher
              </span>
              <span className="rounded-full bg-gold-100 px-2 py-0.5 text-[10px] font-semibold text-gold-800">
                6 roles · {REVIEWER_ROLE}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Select any role to view their specific governance rights, action queue &amp; lifecycle stage view.
            </p>
          </div>

          <div className="mt-1.5 space-y-1">
            {PERSONAS.map((p) => {
              const isSelected = !isReviewer && p.slug === activeSlug;
              const Icon = p.icon;
              return (
                <button
                  key={p.slug}
                  role="menuitem"
                  type="button"
                  disabled={!!p.disabledReason}
                  title={p.disabledReason}
                  onClick={() => handleSelectPersona(p.slug)}
                  className={cn(
                    "group flex w-full items-start gap-3 rounded-lg p-2.5 text-left transition-colors",
                    p.disabledReason && "cursor-not-allowed opacity-50",
                    isSelected
                      ? "bg-navy-800 text-white"
                      : "hover:bg-muted/80 text-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
                      isSelected
                        ? "bg-navy-700 text-gold-300"
                        : "bg-navy-50 text-navy-700 group-hover:bg-navy-100"
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <p className={cn("text-xs font-semibold", isSelected ? "text-white" : "text-navy-900")}>
                        {p.shortLabel}
                      </p>
                      {p.disabledReason ? (
                        <span className="rounded bg-muted px-1 py-0.5 text-[10px] font-medium text-muted-foreground">Disabled</span>
                      ) : isSelected ? (
                        <Check className="size-3.5 text-gold-400" />
                      ) : (
                        <span className="text-[10px] text-muted-foreground">
                          {p.representativeUser.initials}
                        </span>
                      )}
                    </div>
                    <p className={cn("text-xs font-medium", isSelected ? "text-gold-200" : "text-navy-700")}>
                      {p.representativeUser.name}
                    </p>
                    <p className={cn("truncate text-[11px]", isSelected ? "text-navy-200" : "text-muted-foreground")}>
                      {p.roleTitle}
                    </p>
                  </div>
                </button>
              );
            })}
            <button
              role="menuitem"
              type="button"
              onClick={() => { setOpen(false); router.push("/review"); }}
              className={cn("flex w-full items-center gap-3 rounded-lg p-2.5 text-left", isReviewer ? "bg-navy-800 text-white" : "hover:bg-muted/80")}
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-700"><ClipboardCheck className="size-4" /></span>
              <span className="flex-1"><span className="block text-xs font-semibold">{REVIEWER_ROLE}</span><span className={cn("block text-[11px]", isReviewer ? "text-navy-200" : "text-muted-foreground")}>Country specialist · Review changed assumptions</span></span>
              {isReviewer && <Check className="size-3.5 text-gold-400" />}
            </button>
          </div>

          <div className="mt-2 border-t border-border/60 px-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                router.push("/persona");
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium text-navy-600 hover:bg-muted"
            >
              <UserCircle2 className="size-3.5" /> View Persona Overview Matrix
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
