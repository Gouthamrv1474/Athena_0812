"use client";

import { useRouter } from "next/navigation";
import { useLandingPersona } from "@/components/dashboard/landing-persona";
import { buttonVariants } from "@/components/ui/button";
import { getForecast } from "@/lib/forecast-data";
import { saveOwnerSubmission } from "@/lib/owner-submission";
import { cn } from "@/lib/utils";

export function SubmitForOwnerButton({ forecastId }: { forecastId: string }) {
  const router = useRouter();
  const { setPersonaId } = useLandingPersona();
  return (
    <button
      type="button"
      className={cn(buttonVariants({ size: "lg" }), "bg-gold-500 text-navy-900 hover:bg-gold-400")}
      onClick={() => {
        const product = getForecast(forecastId)?.product ?? "SDZ-Semaglutide";
        saveOwnerSubmission({ forecastId, product });
        setPersonaId("owner");
        router.push("/");
      }}
    >
      Review &amp; submit
    </button>
  );
}
