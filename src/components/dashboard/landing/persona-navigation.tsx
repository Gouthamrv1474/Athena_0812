"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { LandingTab } from "@/lib/landing-config";

export function PersonaNavigation({
  tabs,
  value,
  onChange,
}: {
  tabs: LandingTab[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <Tabs value={value} onValueChange={onChange}>
      <TabsList aria-label="Forecast view">
        {tabs.map((tab) => (
          <TabsTrigger key={tab.id} value={tab.id} className="px-3">{tab.label}</TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
