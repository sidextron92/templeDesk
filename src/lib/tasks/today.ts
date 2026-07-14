import type {
  BoardSpaceKind,
  BoardTaskPriority,
  BoardTaskStatus,
} from "./types";

export type TodaySourceTask = {
  id: string;
  title: string;
  status: BoardTaskStatus;
  priority: BoardTaskPriority;
  spaceKind: BoardSpaceKind;
  project: string;
  dueDate: string | null;
  creationSource: string;
  isFocus: boolean;
  createdAt: string;
};

export type TodayQueueReason =
  "overdue" | "due_today" | "recurring" | "recommended";

export type TodayQueueItem = TodaySourceTask & {
  reason: TodayQueueReason;
  label: string;
};

export type TodayData = {
  focusTasks: TodaySourceTask[];
  queue: TodayQueueItem[];
  pulse: Record<BoardSpaceKind, { open: number; done: number }>;
};

const priorityRank: Record<BoardTaskPriority, number> = {
  urgent: 0,
  high: 1,
  normal: 2,
  low: 3,
};

function compareTasks(left: TodaySourceTask, right: TodaySourceTask) {
  return (
    priorityRank[left.priority] - priorityRank[right.priority] ||
    (left.dueDate ?? "9999-12-31").localeCompare(
      right.dueDate ?? "9999-12-31",
    ) ||
    left.createdAt.localeCompare(right.createdAt)
  );
}

function queueItem(
  task: TodaySourceTask,
  reason: TodayQueueReason,
  today: string,
): TodayQueueItem {
  let label: string;
  if (reason === "overdue") label = "Overdue";
  else if (reason === "due_today") label = "Due today";
  else if (reason === "recommended") {
    label =
      task.priority === "urgent" || task.priority === "high"
        ? "Recommended · High priority"
        : "Recommended · Continue progress";
  } else if (task.dueDate && task.dueDate < today) {
    label = "Recurring · Overdue";
  } else {
    label = "Recurring · Due today";
  }

  return { ...task, reason, label };
}

export function composeToday(
  tasks: TodaySourceTask[],
  today: string,
): TodayData {
  const focusTasks = tasks
    .filter((task) => task.isFocus)
    .sort(compareTasks)
    .slice(0, 3);
  const includedIds = new Set(focusTasks.map((task) => task.id));
  const openTasks = tasks.filter((task) => task.status !== "done");

  const addCandidates = (
    candidates: TodaySourceTask[],
    reason: TodayQueueReason,
    queue: TodayQueueItem[],
  ) => {
    for (const task of candidates.sort(compareTasks)) {
      if (includedIds.has(task.id)) continue;
      includedIds.add(task.id);
      queue.push(queueItem(task, reason, today));
    }
  };

  const queue: TodayQueueItem[] = [];
  addCandidates(
    openTasks.filter(
      (task) =>
        task.creationSource !== "recurrence" &&
        Boolean(task.dueDate && task.dueDate < today),
    ),
    "overdue",
    queue,
  );
  addCandidates(
    openTasks.filter(
      (task) => task.creationSource !== "recurrence" && task.dueDate === today,
    ),
    "due_today",
    queue,
  );
  addCandidates(
    openTasks.filter(
      (task) =>
        task.creationSource === "recurrence" &&
        Boolean(task.dueDate && task.dueDate <= today),
    ),
    "recurring",
    queue,
  );
  addCandidates(
    openTasks.filter(
      (task) =>
        task.priority === "urgent" ||
        task.priority === "high" ||
        task.status === "in_progress",
    ),
    "recommended",
    queue,
  );

  const pulse: TodayData["pulse"] = {
    work: { open: 0, done: 0 },
    personal: { open: 0, done: 0 },
  };
  for (const task of tasks) {
    pulse[task.spaceKind][task.status === "done" ? "done" : "open"] += 1;
  }

  return { focusTasks, queue: queue.slice(0, 8), pulse };
}
