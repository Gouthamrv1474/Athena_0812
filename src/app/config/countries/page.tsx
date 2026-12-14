import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { CountryConfigPage } from "@/components/config/country-config";

export default function Page() {
  return <AppShell><Suspense fallback={<p role="status" className="text-sm">Loading…</p>}><CountryConfigPage /></Suspense></AppShell>;
}
