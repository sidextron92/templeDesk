import { ChartNoAxesCombined } from "lucide-react";
import { SectionEmpty } from "@/components/section-empty";
export default function PulsePage() {
  return (
    <SectionEmpty
      title="Business Pulse"
      description="Approved metrics with clear definitions and freshness."
      icon={ChartNoAxesCombined}
    />
  );
}
