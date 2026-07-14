import { and, eq, lte } from "drizzle-orm";

import { getDb } from "@/db";
import {
  recurrenceOccurrences,
  recurrenceRules,
  spaces,
  taskEvents,
  tasks,
} from "@/db/schema";
import type { BoardSpaceKind } from "@/lib/tasks/types";

import {
  fromIndiaCalendarDate,
  getNextOccurrenceDate,
  recurrenceFrequencies,
  type RecurrenceFrequency,
  toIndiaCalendarDate,
} from "./recurrence";

const maximumOccurrencesPerRule = 50;

function isRecurrenceFrequency(value: string): value is RecurrenceFrequency {
  return recurrenceFrequencies.some((frequency) => frequency === value);
}

export async function generateRecurringTasks(
  ownerId: string,
  spaceKind: BoardSpaceKind,
  now = new Date(),
) {
  const db = getDb();
  const dueRules = await db
    .select({ id: recurrenceRules.id })
    .from(recurrenceRules)
    .innerJoin(tasks, eq(recurrenceRules.taskId, tasks.id))
    .innerJoin(spaces, eq(tasks.spaceId, spaces.id))
    .where(
      and(
        eq(recurrenceRules.ownerId, ownerId),
        eq(recurrenceRules.isActive, true),
        lte(recurrenceRules.nextOccurrenceAt, now),
        eq(spaces.kind, spaceKind),
      ),
    );

  let generatedCount = 0;
  for (const dueRule of dueRules) {
    generatedCount += await db.transaction(async (transaction) => {
      const [rule] = await transaction
        .select({
          id: recurrenceRules.id,
          frequency: recurrenceRules.frequency,
          interval: recurrenceRules.interval,
          startsAt: recurrenceRules.startsAt,
          nextOccurrenceAt: recurrenceRules.nextOccurrenceAt,
          endsAt: recurrenceRules.endsAt,
          taskId: recurrenceRules.taskId,
          spaceId: tasks.spaceId,
          projectId: tasks.projectId,
          title: tasks.title,
          description: tasks.description,
          priority: tasks.priority,
          tags: tasks.tags,
        })
        .from(recurrenceRules)
        .innerJoin(tasks, eq(recurrenceRules.taskId, tasks.id))
        .where(
          and(
            eq(recurrenceRules.id, dueRule.id),
            eq(recurrenceRules.ownerId, ownerId),
            eq(recurrenceRules.isActive, true),
          ),
        )
        .limit(1);

      if (!rule || !isRecurrenceFrequency(rule.frequency)) return 0;

      let count = 0;
      let nextOccurrenceAt = rule.nextOccurrenceAt;
      let lastGeneratedAt: Date | null = null;

      while (
        nextOccurrenceAt <= now &&
        count < maximumOccurrencesPerRule &&
        (!rule.endsAt || nextOccurrenceAt <= rule.endsAt)
      ) {
        const [occurrence] = await transaction
          .insert(recurrenceOccurrences)
          .values({
            ownerId,
            ruleId: rule.id,
            scheduledFor: nextOccurrenceAt,
          })
          .onConflictDoNothing()
          .returning({ id: recurrenceOccurrences.id });

        if (occurrence) {
          const [generatedTask] = await transaction
            .insert(tasks)
            .values({
              ownerId,
              spaceId: rule.spaceId,
              projectId: rule.projectId,
              title: rule.title,
              description: rule.description,
              status: "inbox",
              priority: rule.priority,
              tags: rule.tags,
              dueAt: nextOccurrenceAt,
              creationSource: "recurrence",
            })
            .returning({ id: tasks.id });
          if (!generatedTask)
            throw new Error("Recurring task could not be generated.");

          await transaction
            .update(recurrenceOccurrences)
            .set({ generatedTaskId: generatedTask.id })
            .where(eq(recurrenceOccurrences.id, occurrence.id));
          await transaction.insert(taskEvents).values({
            ownerId,
            taskId: generatedTask.id,
            actorUserId: ownerId,
            eventType: "recurring_task_generated",
            payload: {
              recurrenceRuleId: rule.id,
              scheduledFor: nextOccurrenceAt.toISOString(),
              templateTaskId: rule.taskId,
            },
          });
          count += 1;
          lastGeneratedAt = nextOccurrenceAt;
        }

        const nextDate = getNextOccurrenceDate(
          toIndiaCalendarDate(nextOccurrenceAt),
          rule.frequency,
          rule.interval,
          toIndiaCalendarDate(rule.startsAt),
        );
        nextOccurrenceAt = fromIndiaCalendarDate(nextDate);
      }

      await transaction
        .update(recurrenceRules)
        .set({
          isActive: !rule.endsAt || nextOccurrenceAt <= rule.endsAt,
          lastGeneratedAt: lastGeneratedAt ?? undefined,
          nextOccurrenceAt,
          updatedAt: new Date(),
        })
        .where(eq(recurrenceRules.id, rule.id));

      return count;
    });
  }

  return generatedCount;
}
