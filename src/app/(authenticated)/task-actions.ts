"use server";

import { and, asc, count, desc, eq, max, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getDb } from "@/db";
import {
  projects,
  recurrenceRules,
  spaces,
  taskChecklistItems,
  taskEvents,
  tasks,
} from "@/db/schema";
import { requireProfile } from "@/lib/auth";
import {
  boardTaskStatuses,
  type BoardProject,
  type BoardSpaceKind,
  type BoardTask,
  type TaskDetailsInput,
} from "@/lib/tasks/types";
import {
  fromIndiaCalendarDate,
  getNextOccurrenceDate,
  recurrenceFrequencies,
  toIndiaCalendarDate,
} from "@/lib/tasks/recurrence";

const spaceKindSchema = z.enum(["work", "personal"]);
const prioritySchema = z.enum(["low", "normal", "high", "urgent"]);
const createTaskSchema = z.object({
  title: z.string().trim().min(1).max(240),
  projectId: z.string().uuid().nullable(),
  spaceKind: spaceKindSchema,
});
const createProjectSchema = z.object({
  name: z.string().trim().min(1).max(100),
  spaceKind: spaceKindSchema,
});
const updateProjectSchema = z.object({
  projectId: z.string().uuid(),
  name: z.string().trim().min(1).max(100),
  spaceKind: spaceKindSchema,
});
const archiveProjectSchema = z.object({ projectId: z.string().uuid() });
const taskIdSchema = z.object({ taskId: z.string().uuid() });
const checklistCreateSchema = taskIdSchema.extend({
  title: z.string().trim().min(1).max(240),
});
const checklistToggleSchema = z.object({
  itemId: z.string().uuid(),
  complete: z.boolean(),
});
const checklistDeleteSchema = z.object({ itemId: z.string().uuid() });
const recurrenceRuleSchema = taskIdSchema.extend({
  frequency: z.enum(recurrenceFrequencies).nullable(),
  interval: z.number().int().min(1).max(365),
});
const updateStatusSchema = z.object({
  taskId: z.string().uuid(),
  status: z.enum(boardTaskStatuses),
});
const updateDetailsSchema = z.object({
  taskId: z.string().uuid(),
  title: z.string().trim().min(1).max(240),
  description: z.string().trim().max(10_000),
  status: z.enum(boardTaskStatuses),
  priority: prioritySchema,
  tags: z.array(z.string().trim().min(1).max(40)).max(20),
  dueDate: z.iso.date().nullable(),
  projectId: z.string().uuid().nullable(),
  spaceKind: spaceKindSchema,
  creationSource: z.string().trim().min(1).max(80),
  isFocus: z.boolean(),
});

function revalidateTaskViews() {
  revalidatePath("/work");
  revalidatePath("/personal");
}

async function getOwnedSpace(ownerId: string, kind: BoardSpaceKind) {
  const [space] = await getDb()
    .select({ id: spaces.id })
    .from(spaces)
    .where(and(eq(spaces.ownerId, ownerId), eq(spaces.kind, kind)))
    .limit(1);
  if (!space) throw new Error(`${kind} space not found.`);
  return space;
}

async function getOwnedProject(
  ownerId: string,
  spaceId: string,
  projectId: string,
) {
  const [project] = await getDb()
    .select({ id: projects.id, name: projects.name })
    .from(projects)
    .where(
      and(
        eq(projects.id, projectId),
        eq(projects.ownerId, ownerId),
        eq(projects.spaceId, spaceId),
      ),
    )
    .limit(1);
  if (!project) throw new Error("Project not found.");
  return project;
}

async function requireOwnedTask(ownerId: string, taskId: string) {
  const [task] = await getDb()
    .select({ id: tasks.id })
    .from(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.ownerId, ownerId)))
    .limit(1);
  if (!task) throw new Error("Task not found.");
  return task;
}

export async function getTaskExtras(input: { taskId: string }) {
  const values = taskIdSchema.parse(input);
  const profile = await requireProfile();
  await requireOwnedTask(profile.id, values.taskId);
  const db = getDb();
  const [checklist, events, recurrence] = await Promise.all([
    db
      .select({
        id: taskChecklistItems.id,
        title: taskChecklistItems.title,
        completedAt: taskChecklistItems.completedAt,
      })
      .from(taskChecklistItems)
      .where(
        and(
          eq(taskChecklistItems.taskId, values.taskId),
          eq(taskChecklistItems.ownerId, profile.id),
        ),
      )
      .orderBy(asc(taskChecklistItems.position)),
    db
      .select({
        id: taskEvents.id,
        eventType: taskEvents.eventType,
        createdAt: taskEvents.createdAt,
      })
      .from(taskEvents)
      .where(
        and(
          eq(taskEvents.taskId, values.taskId),
          eq(taskEvents.ownerId, profile.id),
        ),
      )
      .orderBy(desc(taskEvents.createdAt))
      .limit(20),
    db
      .select({
        frequency: recurrenceRules.frequency,
        interval: recurrenceRules.interval,
      })
      .from(recurrenceRules)
      .where(
        and(
          eq(recurrenceRules.taskId, values.taskId),
          eq(recurrenceRules.ownerId, profile.id),
          eq(recurrenceRules.isActive, true),
        ),
      )
      .limit(1),
  ]);

  return {
    checklist: checklist.map((item) => ({
      id: item.id,
      title: item.title,
      complete: Boolean(item.completedAt),
    })),
    events: events.map((event) => ({
      id: event.id,
      eventType: event.eventType,
      createdAt: event.createdAt.toISOString(),
    })),
    recurrence: recurrence[0] ?? null,
  };
}

export async function saveRecurrenceRule(input: {
  taskId: string;
  frequency: "daily" | "weekdays" | "weekly" | "monthly" | "custom" | null;
  interval: number;
}) {
  const values = recurrenceRuleSchema.parse(input);
  const profile = await requireProfile();
  const db = getDb();

  const result = await db.transaction(async (transaction) => {
    const [task] = await transaction
      .select({ dueAt: tasks.dueAt })
      .from(tasks)
      .where(and(eq(tasks.id, values.taskId), eq(tasks.ownerId, profile.id)))
      .limit(1);
    if (!task) throw new Error("Task not found.");

    if (values.frequency) {
      const startsAt =
        task.dueAt ?? fromIndiaCalendarDate(toIndiaCalendarDate(new Date()));
      const nextOccurrenceAt = fromIndiaCalendarDate(
        getNextOccurrenceDate(
          toIndiaCalendarDate(startsAt),
          values.frequency,
          values.interval,
        ),
      );
      await transaction
        .insert(recurrenceRules)
        .values({
          ownerId: profile.id,
          taskId: values.taskId,
          frequency: values.frequency,
          interval: values.interval,
          weekdays: values.frequency === "weekdays" ? [1, 2, 3, 4, 5] : [],
          startsAt,
          nextOccurrenceAt,
          isActive: true,
        })
        .onConflictDoUpdate({
          target: recurrenceRules.taskId,
          set: {
            frequency: values.frequency,
            interval: values.interval,
            weekdays: values.frequency === "weekdays" ? [1, 2, 3, 4, 5] : [],
            startsAt,
            nextOccurrenceAt,
            isActive: true,
            updatedAt: new Date(),
          },
        });
    } else {
      await transaction
        .update(recurrenceRules)
        .set({ isActive: false, updatedAt: new Date() })
        .where(
          and(
            eq(recurrenceRules.taskId, values.taskId),
            eq(recurrenceRules.ownerId, profile.id),
          ),
        );
    }

    const [event] = await transaction
      .insert(taskEvents)
      .values({
        ownerId: profile.id,
        taskId: values.taskId,
        actorUserId: profile.id,
        eventType: values.frequency
          ? "recurrence_rule_updated"
          : "recurrence_rule_disabled",
        payload: {
          frequency: values.frequency,
          interval: values.interval,
        },
      })
      .returning({
        id: taskEvents.id,
        eventType: taskEvents.eventType,
        createdAt: taskEvents.createdAt,
      });
    if (!event) throw new Error("Activity could not be recorded.");

    return {
      recurrence: values.frequency
        ? { frequency: values.frequency, interval: values.interval }
        : null,
      event: { ...event, createdAt: event.createdAt.toISOString() },
    };
  });

  revalidateTaskViews();
  return result;
}

export async function addChecklistItem(input: {
  taskId: string;
  title: string;
}) {
  const values = checklistCreateSchema.parse(input);
  const profile = await requireProfile();
  await requireOwnedTask(profile.id, values.taskId);
  const db = getDb();

  const result = await db.transaction(async (transaction) => {
    const [position] = await transaction
      .select({ value: max(taskChecklistItems.position) })
      .from(taskChecklistItems)
      .where(eq(taskChecklistItems.taskId, values.taskId));
    const [item] = await transaction
      .insert(taskChecklistItems)
      .values({
        ownerId: profile.id,
        taskId: values.taskId,
        title: values.title,
        position: (position?.value ?? -1) + 1,
      })
      .returning({
        id: taskChecklistItems.id,
        title: taskChecklistItems.title,
      });
    const [event] = await transaction
      .insert(taskEvents)
      .values({
        ownerId: profile.id,
        taskId: values.taskId,
        actorUserId: profile.id,
        eventType: "checklist_item_added",
        payload: { title: values.title },
      })
      .returning({
        id: taskEvents.id,
        eventType: taskEvents.eventType,
        createdAt: taskEvents.createdAt,
      });
    if (!item || !event)
      throw new Error("Checklist item could not be created.");
    return {
      item: { ...item, complete: false },
      event: { ...event, createdAt: event.createdAt.toISOString() },
    };
  });
  revalidateTaskViews();
  return result;
}

export async function toggleChecklistItem(input: {
  itemId: string;
  complete: boolean;
}) {
  const values = checklistToggleSchema.parse(input);
  const profile = await requireProfile();
  const db = getDb();

  const event = await db.transaction(async (transaction) => {
    const [item] = await transaction
      .update(taskChecklistItems)
      .set({
        completedAt: values.complete ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(taskChecklistItems.id, values.itemId),
          eq(taskChecklistItems.ownerId, profile.id),
        ),
      )
      .returning({ taskId: taskChecklistItems.taskId });
    if (!item) throw new Error("Checklist item not found.");
    const [createdEvent] = await transaction
      .insert(taskEvents)
      .values({
        ownerId: profile.id,
        taskId: item.taskId,
        actorUserId: profile.id,
        eventType: values.complete
          ? "checklist_item_completed"
          : "checklist_item_reopened",
        payload: { itemId: values.itemId },
      })
      .returning({
        id: taskEvents.id,
        eventType: taskEvents.eventType,
        createdAt: taskEvents.createdAt,
      });
    if (!createdEvent) throw new Error("Activity could not be recorded.");
    return { ...createdEvent, createdAt: createdEvent.createdAt.toISOString() };
  });
  revalidateTaskViews();
  return event;
}

export async function deleteChecklistItem(input: { itemId: string }) {
  const values = checklistDeleteSchema.parse(input);
  const profile = await requireProfile();
  const db = getDb();

  const event = await db.transaction(async (transaction) => {
    const [item] = await transaction
      .delete(taskChecklistItems)
      .where(
        and(
          eq(taskChecklistItems.id, values.itemId),
          eq(taskChecklistItems.ownerId, profile.id),
        ),
      )
      .returning({ taskId: taskChecklistItems.taskId });
    if (!item) throw new Error("Checklist item not found.");
    const [createdEvent] = await transaction
      .insert(taskEvents)
      .values({
        ownerId: profile.id,
        taskId: item.taskId,
        actorUserId: profile.id,
        eventType: "checklist_item_deleted",
        payload: { itemId: values.itemId },
      })
      .returning({
        id: taskEvents.id,
        eventType: taskEvents.eventType,
        createdAt: taskEvents.createdAt,
      });
    if (!createdEvent) throw new Error("Activity could not be recorded.");
    return { ...createdEvent, createdAt: createdEvent.createdAt.toISOString() };
  });
  revalidateTaskViews();
  return event;
}

export async function createProject(input: {
  name: string;
  spaceKind: BoardSpaceKind;
}): Promise<BoardProject> {
  const values = createProjectSchema.parse(input);
  const profile = await requireProfile();
  const space = await getOwnedSpace(profile.id, values.spaceKind);
  const [project] = await getDb()
    .insert(projects)
    .values({
      ownerId: profile.id,
      spaceId: space.id,
      name: values.name,
      color: values.spaceKind === "work" ? "#159A8C" : "#C47B25",
    })
    .returning({ id: projects.id, name: projects.name });

  if (!project) throw new Error("Project could not be created.");
  revalidateTaskViews();
  return { ...project, spaceKind: values.spaceKind };
}

export async function updateProject(input: {
  projectId: string;
  name: string;
  spaceKind: BoardSpaceKind;
}) {
  const values = updateProjectSchema.parse(input);
  const profile = await requireProfile();
  const targetSpace = await getOwnedSpace(profile.id, values.spaceKind);
  const db = getDb();

  const result = await db.transaction(async (transaction) => {
    const [existingProject] = await transaction
      .select({ id: projects.id, spaceId: projects.spaceId })
      .from(projects)
      .where(
        and(
          eq(projects.id, values.projectId),
          eq(projects.ownerId, profile.id),
        ),
      )
      .limit(1);
    if (!existingProject) throw new Error("Project not found.");

    const [project] = await transaction
      .update(projects)
      .set({
        name: values.name,
        spaceId: targetSpace.id,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, existingProject.id))
      .returning({ id: projects.id, name: projects.name });
    if (!project) throw new Error("Project could not be updated.");

    const movedTasks =
      existingProject.spaceId === targetSpace.id
        ? []
        : await transaction
            .update(tasks)
            .set({ spaceId: targetSpace.id, updatedAt: new Date() })
            .where(
              and(
                eq(tasks.projectId, existingProject.id),
                eq(tasks.ownerId, profile.id),
              ),
            )
            .returning({ id: tasks.id });

    if (movedTasks.length) {
      await transaction.insert(taskEvents).values(
        movedTasks.map((task) => ({
          ownerId: profile.id,
          taskId: task.id,
          actorUserId: profile.id,
          eventType: "project_moved",
          payload: {
            projectId: project.id,
            spaceKind: values.spaceKind,
          },
        })),
      );
    }

    return {
      project: { ...project, spaceKind: values.spaceKind },
      movedTaskIds: movedTasks.map((task) => task.id),
    };
  });

  revalidateTaskViews();
  return result;
}

export async function archiveProject(input: { projectId: string }) {
  const values = archiveProjectSchema.parse(input);
  const profile = await requireProfile();
  const result = await getDb().transaction(async (transaction) => {
    const [project] = await transaction
      .update(projects)
      .set({ archivedAt: new Date(), updatedAt: new Date() })
      .where(
        and(
          eq(projects.id, values.projectId),
          eq(projects.ownerId, profile.id),
        ),
      )
      .returning({ id: projects.id });
    if (!project) throw new Error("Project not found.");

    const detachedTasks = await transaction
      .update(tasks)
      .set({ projectId: null, updatedAt: new Date() })
      .where(
        and(eq(tasks.projectId, project.id), eq(tasks.ownerId, profile.id)),
      )
      .returning({ id: tasks.id });

    if (detachedTasks.length) {
      await transaction.insert(taskEvents).values(
        detachedTasks.map((task) => ({
          ownerId: profile.id,
          taskId: task.id,
          actorUserId: profile.id,
          eventType: "project_archived",
          payload: { projectId: project.id },
        })),
      );
    }

    return {
      projectId: project.id,
      taskIds: detachedTasks.map((task) => task.id),
    };
  });

  revalidateTaskViews();
  return result;
}

export async function createTask(input: {
  title: string;
  projectId: string | null;
  spaceKind: BoardSpaceKind;
}): Promise<BoardTask> {
  const values = createTaskSchema.parse(input);
  const profile = await requireProfile();
  const space = await getOwnedSpace(profile.id, values.spaceKind);
  const project = values.projectId
    ? await getOwnedProject(profile.id, space.id, values.projectId)
    : null;
  const db = getDb();

  const task = await db.transaction(async (transaction) => {
    const [createdTask] = await transaction
      .insert(tasks)
      .values({
        ownerId: profile.id,
        spaceId: space.id,
        projectId: values.projectId,
        title: values.title,
        status: "inbox",
        priority: "normal",
        tags: [],
      })
      .returning({
        id: tasks.id,
        title: tasks.title,
        status: tasks.status,
        projectId: tasks.projectId,
        priority: tasks.priority,
        tags: tasks.tags,
      });
    if (!createdTask) throw new Error("Task could not be created.");

    await transaction.insert(taskEvents).values({
      ownerId: profile.id,
      taskId: createdTask.id,
      actorUserId: profile.id,
      eventType: "task_created",
      payload: { spaceKind: values.spaceKind },
    });
    return createdTask;
  });

  revalidateTaskViews();
  return {
    ...task,
    ownerId: profile.id,
    ownerName: profile.name,
    description: "",
    spaceKind: values.spaceKind,
    project: project?.name ?? "No project",
    dueDate: null,
    creationSource: "manual",
    isFocus: false,
  };
}

export async function updateTaskStatus(input: {
  taskId: string;
  status: (typeof boardTaskStatuses)[number];
}) {
  const values = updateStatusSchema.parse(input);
  const profile = await requireProfile();
  const db = getDb();

  await db.transaction(async (transaction) => {
    const [updatedTask] = await transaction
      .update(tasks)
      .set({
        status: values.status,
        completedAt: values.status === "done" ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(and(eq(tasks.id, values.taskId), eq(tasks.ownerId, profile.id)))
      .returning({ id: tasks.id });
    if (!updatedTask) throw new Error("Task not found.");

    await transaction.insert(taskEvents).values({
      ownerId: profile.id,
      taskId: values.taskId,
      actorUserId: profile.id,
      eventType: "status_changed",
      payload: { status: values.status },
    });
  });

  revalidateTaskViews();
}

export async function updateTaskDetails(
  input: TaskDetailsInput,
): Promise<BoardTask> {
  const values = updateDetailsSchema.parse(input);
  const profile = await requireProfile();
  const space = await getOwnedSpace(profile.id, values.spaceKind);
  const project = values.projectId
    ? await getOwnedProject(profile.id, space.id, values.projectId)
    : null;
  const dueAt = values.dueDate
    ? new Date(`${values.dueDate}T00:00:00+05:30`)
    : null;
  const db = getDb();

  const task = await db.transaction(async (transaction) => {
    if (values.isFocus) {
      const [focusCount] = await transaction
        .select({ value: count() })
        .from(tasks)
        .where(
          and(
            eq(tasks.ownerId, profile.id),
            eq(tasks.isFocus, true),
            ne(tasks.id, values.taskId),
          ),
        );
      if ((focusCount?.value ?? 0) >= 3) {
        throw new Error("Focus Three already has three tasks.");
      }
    }

    const [existingTask] = await transaction
      .select({ isFocus: tasks.isFocus })
      .from(tasks)
      .where(and(eq(tasks.id, values.taskId), eq(tasks.ownerId, profile.id)))
      .limit(1);
    if (!existingTask) throw new Error("Task not found.");

    const [updatedTask] = await transaction
      .update(tasks)
      .set({
        title: values.title,
        description: values.description || null,
        status: values.status,
        priority: values.priority,
        tags: values.tags,
        dueAt,
        spaceId: space.id,
        projectId: values.projectId,
        creationSource: values.creationSource,
        isFocus: values.isFocus,
        completedAt: values.status === "done" ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(and(eq(tasks.id, values.taskId), eq(tasks.ownerId, profile.id)))
      .returning({
        id: tasks.id,
        title: tasks.title,
        description: tasks.description,
        status: tasks.status,
        projectId: tasks.projectId,
        priority: tasks.priority,
        tags: tasks.tags,
        creationSource: tasks.creationSource,
        isFocus: tasks.isFocus,
      });
    if (!updatedTask) throw new Error("Task not found.");

    await transaction.insert(taskEvents).values({
      ownerId: profile.id,
      taskId: values.taskId,
      actorUserId: profile.id,
      eventType: "task_updated",
      payload: {
        spaceKind: values.spaceKind,
        status: values.status,
        priority: values.priority,
      },
    });
    if (existingTask.isFocus !== values.isFocus) {
      await transaction.insert(taskEvents).values({
        ownerId: profile.id,
        taskId: values.taskId,
        actorUserId: profile.id,
        eventType: values.isFocus ? "focus_task_added" : "focus_task_removed",
        payload: { isFocus: values.isFocus },
      });
    }
    return updatedTask;
  });

  revalidateTaskViews();
  return {
    ...task,
    ownerId: profile.id,
    ownerName: profile.name,
    description: task.description ?? "",
    spaceKind: values.spaceKind,
    project: project?.name ?? "No project",
    due: values.dueDate ?? undefined,
    dueDate: values.dueDate,
  };
}
