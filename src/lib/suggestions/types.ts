import type {
  BoardProject,
  BoardSpaceKind,
  BoardTaskPriority,
} from "@/lib/tasks/types";

export type SuggestionFields = {
  title: string;
  description: string;
  priority: BoardTaskPriority;
  spaceKind: BoardSpaceKind;
  projectId: string | null;
  dueDate: string | null;
};

export type TaskSuggestionView = {
  id: string;
  sourceType: string;
  sourceReference: string;
  sourceContext: Record<string, unknown>;
  proposedFields: SuggestionFields;
  reason: string;
  confidence: number;
  state: "pending" | "snoozed";
  fingerprint: string;
  snoozedUntil: string | null;
};

export type SuggestionReviewData = {
  projects: BoardProject[];
  suggestions: TaskSuggestionView[];
};
