import type { Metadata } from "next";
import { Jost } from "next/font/google";
import "./globals.css";
import { GovernanceProvider } from "@/components/governance/governance-store";
import { TourProvider } from "@/components/tour/tour-context";
import { TourPanel } from "@/components/tour/tour-panel";

// Jost is the brand-recommended free alternative to Futura Now.
const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Sandoz Athena",
  description: "Sandoz Athena forecasting platform",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${jost.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <GovernanceProvider>
          <TourProvider>
            {children}
            <TourPanel />
          </TourProvider>
        </GovernanceProvider>
      </body>
    </html>
  );
}
