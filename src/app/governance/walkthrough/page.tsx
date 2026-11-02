import { Journey } from "@/components/governance/journey";
import { WALKTHROUGH_FORECAST } from "@/lib/governance/walkthrough";

export default function WalkthroughPage() {
  return <Journey forecastId={WALKTHROUGH_FORECAST} walkthrough />;
}
