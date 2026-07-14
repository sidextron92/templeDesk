import { ShieldCheck } from "lucide-react";
import { SectionEmpty } from "@/components/section-empty";
export default function AdminPage() {
  return (
    <SectionEmpty
      title="Administration"
      description="Operational health, roles, schedules, and data sources."
      icon={ShieldCheck}
    />
  );
}
