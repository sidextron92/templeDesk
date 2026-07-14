import { describe, expect, it } from "vitest";

import type { BoardTask } from "./types";
import { filterBoardTasks, type TaskFilters } from "./filters";

const baseTask: BoardTask = {
  id: "task-1",
  title: "Prepare launch notes",
  description: "",
  status: "next",
  spaceKind: "work",
  ownerId: "owner-1",
  ownerName: "Alex",
  projectId: "project-1",
  project: "Launch",
  priority: "high",
  dueDate: "2026-07-15",
  tags: ["release"],
  creationSource: "manual",
  isFocus: false,
};

const defaultFilters: TaskFilters = {
  dueDate: "all",
  ownerId: "all",
  priority: "all",
  projectId: "all",
  query: "",
  status: "all",
  today: "2026-07-15",
};

describe("filterBoardTasks", () => {
  it("combines status, owner, and search filters", () => {
    expect(
      filterBoardTasks([baseTask], {
        ...defaultFilters,
        ownerId: "owner-1",
        query: "release",
        status: "next",
      }),
    ).toEqual([baseTask]);

    expect(
      filterBoardTasks([baseTask], {
        ...defaultFilters,
        ownerId: "owner-2",
      }),
    ).toEqual([]);
  });

  it("separates overdue, today, upcoming, and unscheduled tasks", () => {
    const tasks = [
      { ...baseTask, id: "overdue", dueDate: "2026-07-14" },
      baseTask,
      { ...baseTask, id: "upcoming", dueDate: "2026-07-16" },
      { ...baseTask, id: "none", dueDate: null },
      {
        ...baseTask,
        id: "completed-overdue",
        status: "done" as const,
        dueDate: "2026-07-14",
      },
    ];

    expect(
      filterBoardTasks(tasks, { ...defaultFilters, dueDate: "overdue" }).map(
        (task) => task.id,
      ),
    ).toEqual(["overdue"]);
    expect(
      filterBoardTasks(tasks, { ...defaultFilters, dueDate: "today" }).map(
        (task) => task.id,
      ),
    ).toEqual(["task-1"]);
    expect(
      filterBoardTasks(tasks, { ...defaultFilters, dueDate: "upcoming" }).map(
        (task) => task.id,
      ),
    ).toEqual(["upcoming"]);
    expect(
      filterBoardTasks(tasks, { ...defaultFilters, dueDate: "none" }).map(
        (task) => task.id,
      ),
    ).toEqual(["none"]);
  });
});
