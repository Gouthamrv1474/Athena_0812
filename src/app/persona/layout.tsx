import type { ReactNode } from "react";
import { TourProvider } from "@/components/tour/tour-context";
import { TourPanel } from "@/components/tour/tour-panel";

export default function PersonaLayout({ children }: { children: ReactNode }) {
  return (
    <TourProvider>
      {children}
      <TourPanel />
    </TourProvider>
  );
}
