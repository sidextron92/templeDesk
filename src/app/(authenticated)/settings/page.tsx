import { Settings } from "lucide-react";
import { SectionEmpty } from "@/components/section-empty";
export default function SettingsPage() {
  return (
    <SectionEmpty
      title="Settings"
      description="Profile, preferences, integrations, and workspace controls."
      icon={Settings}
    />
  );
}
