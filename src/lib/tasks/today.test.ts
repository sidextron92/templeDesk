import { describe, expect, it } from "vitest";

import { composeToday, type TodaySourceTask } from "./today";

function task(
  id: string,
  overrides: Partial<TodaySourceTask> = {},
): TodaySourceTask {
  return {
    id,
    title: id,
    status: "next",
    priority: "normal",
    spaceKind: "work",
    project: "No project",
    dueDate: null,
    creationSource: "manual",
    isFocus: false,
    createdAt: "2026-07-15T00:00:00.000Z",
    ...overrides,
  };
}

describe("composeToday", () => {
  it("limits Focus Three and excludes focused tasks from the queue", () => {
    const result = composeToday(
      [
        task("focus-1", { isFocus: true, dueDate: "2026-07-14" }),
        task("focus-2", { isFocus: true }),
        task("focus-3", { isFocus: true }),
        task("focus-4", { isFocus: true }),
      ],
      "2026-07-15",
    );

    expect(result.focusTasks).toHaveLength(3);
    expect(result.queue.some((item) => item.id === "focus-1")).toBe(false);
  });

  it("classifies and deduplicates due and recurring tasks", () => {
    const result = composeToday(
      [
        task("overdue", { dueDate: "2026-07-14" }),
        task("today", { dueDate: "2026-07-15" }),
        task("recurring", {
          creationSource: "recurrence",
          dueDate: "2026-07-15",
        }),
      ],
      "2026-07-15",
    );

    expect(result.queue.map(({ id, reason }) => [id, reason])).toEqual([
      ["overdue", "overdue"],
      ["today", "due_today"],
      ["recurring", "recurring"],
    ]);
  });

  it("labels recommendations and calculates space pulse", () => {
    const result = composeToday(
      [
        task("recommended", { priority: "high" }),
        task("personal-done", {
          spaceKind: "personal",
          status: "done",
        }),
      ],
      "2026-07-15",
    );

    expect(result.queue[0]).toMatchObject({
      id: "recommended",
      label: "Recommended · High priority",
      reason: "recommended",
    });
    expect(result.pulse).toEqual({
      work: { open: 1, done: 0 },
      personal: { open: 0, done: 1 },
    });
  });
});
