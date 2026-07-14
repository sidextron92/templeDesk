"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getDb } from "@/db";
import {
  projects,
  spaces,
  suggestionEvents,
  taskEvents,
  taskSuggestions,
  tasks,
} from "@/db/schema";
import { requireProfile } from "@/lib/auth";

const prioritySchema = z.enum(["low", "normal", "high", "urgent"]);
const spaceKindSchema = z.enum(["work", "personal"]);
const fieldsSchema = z.object({
  title: z.string().trim().min(1).max(240),
  description: z.string().trim().max(10_000),
  priority: prioritySchema,
  spaceKind: spaceKindSchema,
  projectId: z.string().uuid().nullable(),
  dueDate: z.iso.date().nullable(),
});
const acceptSchema = z.object({
  suggestionId: z.string().uuid(),
  fields: fieldsSchema,
});
const suggestionIdSchema = z.object({ suggestionId: z.string().uuid() });
const snoozeSchema = suggestionIdSchema.extend({
  duration: z.enum(["tomorrow", "next_week"]),
});

function revalidateSuggestionViews() {
  revalidatePath("/");
  revalidatePath("/work");
  revalidatePath("/personal");
}

export async function acceptSuggestion(input: z.infer<typeof acceptSchema>) {
  const values = acceptSchema.parse(input);
  const profile = await requireProfile();
  const db = getDb();

  const result = await db.transaction(async (transaction) => {
    const [beforeDecision] = await transaction
      .select({ state: taskSuggestions.state })
      .from(taskSuggestions)
      .where(
        and(
          eq(taskSuggestions.id, values.suggestionId),
          eq(taskSuggestions.ownerId, profile.id),
        ),
      )
      .limit(1);
    const [claimed] = await transaction
      .update(taskSuggestions)
      .set({
        state: "accepted",
        decidedAt: new Date(),
        decidedBy: profile.id,
        proposedFields: values.fields,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(taskSuggestions.id, values.suggestionId),
          eq(taskSuggestions.ownerId, profile.id),
          inArray(taskSuggestions.state, ["pending", "snoozed"]),
        ),
      )
      .returning({
        id: taskSuggestions.id,
        previousSourceType: taskSuggestions.sourceType,
        sourceReference: taskSuggestions.sourceReference,
      });

    if (!claimed) {
      const [existing] = await transaction
        .select({
          state: taskSuggestions.state,
          createdTaskId: taskSuggestions.createdTaskId,
        })
        .from(taskSuggestions)
        .where(
          and(
            eq(taskSuggestions.id, values.suggestionId),
            eq(taskSuggestions.ownerId, profile.id),
          ),
        )
        .limit(1);
      if (existing?.state === "accepted" && existing.createdTaskId) {
        return { taskId: existing.createdTaskId, alreadyAccepted: true };
      }
      throw new Error("Suggestion is no longer available.");
    }

    const [space] = await transaction
      .select({ id: spaces.id })
      .from(spaces)
      .where(
        and(
          eq(spaces.ownerId, profile.id),
          eq(spaces.kind, values.fields.spaceKind),
        ),
      )
      .limit(1);
    if (!space) throw new Error("Destination space not found.");

    if (values.fields.projectId) {
      const [project] = await transaction
        .select({ id: projects.id })
        .from(projects)
        .where(
          and(
            eq(projects.id, values.fields.projectId),
            eq(projects.ownerId, profile.id),
            eq(projects.spaceId, space.id),
          ),
        )
        .limit(1);
      if (!project) throw new Error("Destination project not found.");
    }

    const dueAt = values.fields.dueDate
      ? new Date(`${values.fields.dueDate}T00:00:00+05:30`)
      : null;
    const [createdTask] = await transaction
      .insert(tasks)
      .values({
        ownerId: profile.id,
        spaceId: space.id,
        projectId: values.fields.projectId,
        title: values.fields.title,
        description: values.fields.description || null,
        status: "inbox",
        priority: values.fields.priority,
        tags: [],
        dueAt,
        creationSource: `suggestion:${claimed.previousSourceType}`,
      })
      .returning({ id: tasks.id });
    if (!createdTask) throw new Error("Accepted task could not be created.");

    await transaction
      .update(taskSuggestions)
      .set({ createdTaskId: createdTask.id, updatedAt: new Date() })
      .where(eq(taskSuggestions.id, claimed.id));
    await transaction.insert(taskEvents).values({
      ownerId: profile.id,
      taskId: createdTask.id,
      actorUserId: profile.id,
      eventType: "task_created_from_suggestion",
      payload: {
        sourceReference: claimed.sourceReference,
        suggestionId: claimed.id,
      },
    });
    await transaction.insert(suggestionEvents).values({
      ownerId: profile.id,
      suggestionId: claimed.id,
      actorUserId: profile.id,
      eventType: "suggestion_accepted",
      previousState:
        beforeDecision?.state === "snoozed" ? "snoozed" : "pending",
      nextState: "accepted",
      payload: { createdTaskId: createdTask.id },
    });

    return { taskId: createdTask.id, alreadyAccepted: false };
  });

  revalidateSuggestionViews();
  return result;
}

export async function rejectSuggestion(input: { suggestionId: string }) {
  const values = suggestionIdSchema.parse(input);
  const profile = await requireProfile();

  const result = await getDb().transaction(async (transaction) => {
    const [beforeDecision] = await transaction
      .select({ state: taskSuggestions.state })
      .from(taskSuggestions)
      .where(
        and(
          eq(taskSuggestions.id, values.suggestionId),
          eq(taskSuggestions.ownerId, profile.id),
        ),
      )
      .limit(1);
    const [rejected] = await transaction
      .update(taskSuggestions)
      .set({
        state: "rejected",
        decidedAt: new Date(),
        decidedBy: profile.id,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(taskSuggestions.id, values.suggestionId),
          eq(taskSuggestions.ownerId, profile.id),
          inArray(taskSuggestions.state, ["pending", "snoozed"]),
        ),
      )
      .returning({ id: taskSuggestions.id, state: taskSuggestions.state });
    if (!rejected) throw new Error("Suggestion is no longer available.");

    await transaction.insert(suggestionEvents).values({
      ownerId: profile.id,
      suggestionId: rejected.id,
      actorUserId: profile.id,
      eventType: "suggestion_rejected",
      previousState:
        beforeDecision?.state === "snoozed" ? "snoozed" : "pending",
      nextState: "rejected",
    });
    return { suggestionId: rejected.id };
  });

  revalidateSuggestionViews();
  return result;
}

export async function snoozeSuggestion(input: {
  suggestionId: string;
  duration: "tomorrow" | "next_week";
}) {
  const values = snoozeSchema.parse(input);
  const profile = await requireProfile();
  const snoozedUntil = new Date();
  snoozedUntil.setDate(
    snoozedUntil.getDate() + (values.duration === "tomorrow" ? 1 : 7),
  );

  const result = await getDb().transaction(async (transaction) => {
    const [beforeDecision] = await transaction
      .select({ state: taskSuggestions.state })
      .from(taskSuggestions)
      .where(
        and(
          eq(taskSuggestions.id, values.suggestionId),
          eq(taskSuggestions.ownerId, profile.id),
        ),
      )
      .limit(1);
    const [snoozed] = await transaction
      .update(taskSuggestions)
      .set({
        state: "snoozed",
        snoozedUntil,
        decidedAt: new Date(),
        decidedBy: profile.id,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(taskSuggestions.id, values.suggestionId),
          eq(taskSuggestions.ownerId, profile.id),
          inArray(taskSuggestions.state, ["pending", "snoozed"]),
        ),
      )
      .returning({ id: taskSuggestions.id });
    if (!snoozed) throw new Error("Suggestion is no longer available.");

    await transaction.insert(suggestionEvents).values({
      ownerId: profile.id,
      suggestionId: snoozed.id,
      actorUserId: profile.id,
      eventType: "suggestion_snoozed",
      previousState:
        beforeDecision?.state === "snoozed" ? "snoozed" : "pending",
      nextState: "snoozed",
      payload: {
        duration: values.duration,
        snoozedUntil: snoozedUntil.toISOString(),
      },
    });
    return {
      suggestionId: snoozed.id,
      snoozedUntil: snoozedUntil.toISOString(),
    };
  });

  revalidateSuggestionViews();
  return result;
}

export async function undoSuggestionDecision(input: { suggestionId: string }) {
  const values = suggestionIdSchema.parse(input);
  const profile = await requireProfile();

  const result = await getDb().transaction(async (transaction) => {
    const [suggestion] = await transaction
      .select({
        id: taskSuggestions.id,
        state: taskSuggestions.state,
        createdTaskId: taskSuggestions.createdTaskId,
      })
      .from(taskSuggestions)
      .where(
        and(
          eq(taskSuggestions.id, values.suggestionId),
          eq(taskSuggestions.ownerId, profile.id),
        ),
      )
      .limit(1);
    if (!suggestion || suggestion.state === "pending") {
      throw new Error("Suggestion decision cannot be undone.");
    }

    if (suggestion.state === "accepted" && suggestion.createdTaskId) {
      await transaction
        .delete(tasks)
        .where(
          and(
            eq(tasks.id, suggestion.createdTaskId),
            eq(tasks.ownerId, profile.id),
          ),
        );
    }

    await transaction
      .update(taskSuggestions)
      .set({
        state: "pending",
        snoozedUntil: null,
        decidedAt: null,
        decidedBy: null,
        createdTaskId: null,
        updatedAt: new Date(),
      })
      .where(eq(taskSuggestions.id, suggestion.id));
    await transaction.insert(suggestionEvents).values({
      ownerId: profile.id,
      suggestionId: suggestion.id,
      actorUserId: profile.id,
      eventType: "suggestion_decision_undone",
      previousState: suggestion.state,
      nextState: "pending",
      payload: { removedTaskId: suggestion.createdTaskId },
    });

    return { suggestionId: suggestion.id };
  });

  revalidateSuggestionViews();
  return result;
}
