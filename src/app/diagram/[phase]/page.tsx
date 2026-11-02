import { notFound } from "next/navigation";
import { FlowDiagram } from "@/components/governance/flow-diagram";
import { PHASE_ORDER, type PhaseId } from "@/lib/governance/flow";

// Opt segment out of Next.js Cache Components instant shell validation
export const instant = false;

// Bare diagram view, used to render the flow into shareable documents.
export function generateStaticParams() {
  return PHASE_ORDER.map((phase) => ({ phase }));
}

export default async function DiagramPage({ params }: { params: Promise<{ phase: string }> }) {
  const { phase } = await params;
  if (!PHASE_ORDER.includes(phase as PhaseId)) notFound();
  return (
    <div className="bg-white p-3">
      <FlowDiagram phase={phase as PhaseId} />
    </div>
  );
}
