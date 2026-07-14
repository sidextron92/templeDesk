import { NotebookText } from "lucide-react";
import { SectionEmpty } from "@/components/section-empty";
export default function LogbookPage() {
  return (
    <SectionEmpty
      title="Logbook"
      description="Reflections, meetings, decisions, and reviews."
      icon={NotebookText}
    />
  );
}
