import { and, asc, eq, inArray, isNull } from "drizzle-orm";

import { getDb } from "@/db";
import {
  projects,
  spaces,
  taskChecklistItems,
  tasks,
  users,
} from "@/db/schema";

import type { BoardData, BoardSpaceKind, BoardTask } from "./types";

function formatDueDate(dueAt: Date | null) {
  if (!dueAt) return undefined;

  const dateFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const dueDate = dateFormatter.format(dueAt);
  const today = dateFormatter.format(new Date());
  const tomorrow = dateFormatter.format(new Date(Date.now() + 86_400_000));

  if (dueDate === today) return "Today";
  if (dueDate === tomorrow) return "Tomorrow";

  return new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Kolkata",
    month: "short",
    day: "numeric",
  }).format(dueAt);
}

function formatDateInput(dueAt: Date | null) {
  if (!dueAt) return null;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(dueAt);
}

export async function getBoardData(
  ownerId: string,
  spaceKind: BoardSpaceKind,
): Promise<BoardData> {
  const db = getDb();
  const [selectedSpace] = await db
    .select({ id: spaces.id })
    .from(spaces)
    .where(and(eq(spaces.ownerId, ownerId), eq(spaces.kind, spaceKind)))
    .limit(1);

  if (!selectedSpace)
    return { owners: [], projects: [], projectCatalog: [], tasks: [] };

  const projectCatalog = await db
    .select({
      id: projects.id,
      name: projects.name,
      spaceKind: spaces.kind,
    })
    .from(projects)
    .innerJoin(spaces, eq(projects.spaceId, spaces.id))
    .where(
      and(
        eq(projects.ownerId, ownerId),
        eq(spaces.ownerId, ownerId),
        isNull(projects.archivedAt),
      ),
    )
    .orderBy(asc(spaces.kind), asc(projects.name));
  const projectRows = projectCatalog.filter(
    (project) => project.spaceKind === spaceKind,
  );
  const [selectedOwner] = await db
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(eq(users.id, ownerId))
    .limit(1);

  const taskRows = await db
    .select({
      id: tasks.id,
      ownerId: tasks.ownerId,
      ownerName: users.name,
      title: tasks.title,
      description: tasks.description,
      status: tasks.status,
      projectId: tasks.projectId,
      project: projects.name,
      priority: tasks.priority,
      dueAt: tasks.dueAt,
      tags: tasks.tags,
      creationSource: tasks.creationSource,
      isFocus: tasks.isFocus,
    })
    .from(tasks)
    .innerJoin(users, eq(tasks.ownerId, users.id))
    .leftJoin(projects, eq(tasks.projectId, projects.id))
    .where(and(eq(tasks.ownerId, ownerId), eq(tasks.spaceId, selectedSpace.id)))
    .orderBy(asc(tasks.position), asc(tasks.createdAt));

  const checklistRows = taskRows.length
    ? await db
        .select({
          taskId: taskChecklistItems.taskId,
          completedAt: taskChecklistItems.completedAt,
        })
        .from(taskChecklistItems)
        .where(
          and(
            eq(taskChecklistItems.ownerId, ownerId),
            inArray(
              taskChecklistItems.taskId,
              taskRows.map((task) => task.id),
            ),
          ),
        )
    : [];

  const checklistByTask = new Map<
    string,
    { complete: number; total: number }
  >();
  for (const item of checklistRows) {
    const count = checklistByTask.get(item.taskId) ?? {
      complete: 0,
      total: 0,
    };
    count.total += 1;
    if (item.completedAt) count.complete += 1;
    checklistByTask.set(item.taskId, count);
  }

  return {
    owners: selectedOwner ? [selectedOwner] : [],
    projects: projectRows,
    projectCatalog,
    tasks: taskRows.map((task): BoardTask => ({
      id: task.id,
      title: task.title,
      description: task.description ?? "",
      status: task.status,
      spaceKind,
      ownerId: task.ownerId,
      ownerName: task.ownerName,
      projectId: task.projectId,
      project: task.project ?? "No project",
      priority: task.priority,
      due: formatDueDate(task.dueAt),
      dueDate: formatDateInput(task.dueAt),
      tags: task.tags,
      creationSource: task.creationSource,
      isFocus: task.isFocus,
      checklist: checklistByTask.get(task.id),
    })),
  };
}
