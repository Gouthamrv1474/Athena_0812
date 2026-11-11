import type { ReactNode } from "react";

// The demo tour provider and panel live in the root layout so walkthroughs can cross modules.
export default function PersonaLayout({ children }: { children: ReactNode }) {
  return children;
}
