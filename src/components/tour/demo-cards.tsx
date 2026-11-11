"use client";

import Link from "next/link";
import { ArrowUpRight, Play, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { useTour } from "@/components/tour/tour-context";
import { TOUR_LIST } from "@/lib/tour-steps";
import { cn } from "@/lib/utils";

/** One card per demo: start its guided walkthrough, or open the module freely. */
export function DemoCards() {
  const { start } = useTour();
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {TOUR_LIST.map((tour, index) => (
        <Card key={tour.id} className={cn(index === 0 && "md:col-span-2 border-navy-200 bg-navy-50/50")}>
          <CardHeader>
            <CardTitle className="text-lg text-navy-800">{tour.title}</CardTitle>
            <CardDescription>{tour.summary}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">
              For: {tour.audience} · {tour.steps.length} steps
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => start(tour.id)} className={cn(buttonVariants({ size: "lg" }))}>
                <Play /> Start walkthrough
              </button>
              <Link href={tour.href} className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
                Open freely <ArrowUpRight />
              </Link>
            </div>
          </CardContent>
        </Card>
      ))}
      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-navy-800">
            <ShieldCheck className="size-5 text-gold-600" /> Governance flow
          </CardTitle>
          <CardDescription>
            Roles, steps and hand-offs across Initial, Before L-3 and After L-3. It has its own guided walkthrough that plays one
            update across Owner, FC CoE, Country and Region.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Link href="/governance/walkthrough" className={cn(buttonVariants({ size: "lg" }))}>
            <Play /> Start walkthrough
          </Link>
          <Link href="/governance" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
            Open freely <ArrowUpRight />
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
