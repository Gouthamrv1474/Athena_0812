import { AppShell } from "@/components/layout/app-shell";

// Each step screen draws its own chrome (breadcrumb, stepper, action bar); the shell is shared with the rest of the app.
export default function ForecastLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
