import type { BoardTask, BoardTaskStatus } from "./types";

export type DueDateFilter = "all" | "overdue" | "today" | "upcoming" | "none";

export type TaskFilters = {
  dueDate: DueDateFilter;
  ownerId: string;
  priority: string;
  projectId: string;
  query: string;
  status: "all" | BoardTaskStatus;
  today: string;
};

function matchesDueDate(task: BoardTask, filter: DueDateFilter, today: string) {
  if (filter === "all") return true;
  if (filter === "none") return task.dueDate === null;
  if (!task.dueDate) return false;
  if (filter === "today") return task.dueDate === today;
  if (filter === "overdue") {
    return task.status !== "done" && task.dueDate < today;
  }
  return task.dueDate > today;
}

export function filterBoardTasks(tasks: BoardTask[], filters: TaskFilters) {
  const query = filters.query.trim().toLowerCase();

  return tasks.filter(
    (task) =>
      (filters.projectId === "all" || task.projectId === filters.projectId) &&
      (filters.priority === "all" || task.priority === filters.priority) &&
      (filters.status === "all" || task.status === filters.status) &&
      (filters.ownerId === "all" || task.ownerId === filters.ownerId) &&
      matchesDueDate(task, filters.dueDate, filters.today) &&
      (!query ||
        task.title.toLowerCase().includes(query) ||
        task.tags.some((tag) => tag.toLowerCase().includes(query))),
  );
}
