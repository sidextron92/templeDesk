export const boardTaskStatuses = [
  "inbox",
  "next",
  "in_progress",
  "waiting",
  "done",
] as const;

export type BoardTaskStatus = (typeof boardTaskStatuses)[number];
export type BoardTaskPriority = "low" | "normal" | "high" | "urgent";
export type BoardSpaceKind = "work" | "personal";

export type BoardProject = {
  id: string;
  name: string;
  spaceKind: BoardSpaceKind;
};

export type BoardOwner = {
  id: string;
  name: string;
};

export type BoardTask = {
  id: string;
  title: string;
  description: string;
  status: BoardTaskStatus;
  spaceKind: BoardSpaceKind;
  ownerId: string;
  ownerName: string;
  projectId: string | null;
  project: string;
  priority: BoardTaskPriority;
  due?: string;
  dueDate: string | null;
  tags: string[];
  creationSource: string;
  isFocus: boolean;
  checklist?: { complete: number; total: number };
};

export type BoardData = {
  owners: BoardOwner[];
  projects: BoardProject[];
  projectCatalog: BoardProject[];
  tasks: BoardTask[];
};

export type TaskDetailsInput = {
  taskId: string;
  title: string;
  description: string;
  status: BoardTaskStatus;
  priority: BoardTaskPriority;
  tags: string[];
  dueDate: string | null;
  projectId: string | null;
  spaceKind: BoardSpaceKind;
  creationSource: string;
  isFocus: boolean;
};
