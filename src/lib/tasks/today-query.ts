import { asc, eq } from "drizzle-orm";

import { getDb } from "@/db";
import { projects, spaces, tasks } from "@/db/schema";
import { toIndiaCalendarDate } from "@/lib/tasks/recurrence";

import { composeToday, type TodaySourceTask } from "./today";

export async function getTodayData(ownerId: string, now = new Date()) {
  const taskRows = await getDb()
    .select({
      id: tasks.id,
      title: tasks.title,
      status: tasks.status,
      priority: tasks.priority,
      spaceKind: spaces.kind,
      project: projects.name,
      dueAt: tasks.dueAt,
      creationSource: tasks.creationSource,
      isFocus: tasks.isFocus,
      createdAt: tasks.createdAt,
    })
    .from(tasks)
    .innerJoin(spaces, eq(tasks.spaceId, spaces.id))
    .leftJoin(projects, eq(tasks.projectId, projects.id))
    .where(eq(tasks.ownerId, ownerId))
    .orderBy(asc(tasks.createdAt));

  const sourceTasks = taskRows.map((task): TodaySourceTask => ({
    id: task.id,
    title: task.title,
    status: task.status,
    priority: task.priority,
    spaceKind: task.spaceKind,
    project: task.project ?? "No project",
    dueDate: task.dueAt ? toIndiaCalendarDate(task.dueAt) : null,
    creationSource: task.creationSource,
    isFocus: task.isFocus,
    createdAt: task.createdAt.toISOString(),
  }));

  return composeToday(sourceTasks, toIndiaCalendarDate(now));
}
