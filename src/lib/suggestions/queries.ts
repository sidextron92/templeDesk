import { and, asc, eq, isNull, lte, or } from "drizzle-orm";

import { getDb } from "@/db";
import { projects, spaces, taskSuggestions } from "@/db/schema";

import type {
  SuggestionFields,
  SuggestionReviewData,
  TaskSuggestionView,
} from "./types";

const seededSuggestions = [
  {
    sourceType: "slack_summary",
    sourceReference: "seed:slack:launch:coverage",
    sourceContext: {
      channel: "#launch",
      author: "Priya",
      summary:
        "Priya asked for a named support owner and confirmed coverage window before launch day.",
    },
    proposedFields: {
      title: "Confirm support coverage for launch day",
      description: "Name the support owner and confirm the launch-day window.",
      priority: "high",
      spaceKind: "work",
      projectId: null,
      dueDate: null,
    } satisfies SuggestionFields,
    reason: "A named launch-day support owner was requested.",
    confidence: "0.920",
    fingerprint: "seed-slack-launch-support-coverage-v1",
  },
  {
    sourceType: "gmail_summary",
    sourceReference: "seed:gmail:partner:onboarding-notes",
    sourceContext: {
      sender: "partnerships@example.com",
      subject: "Onboarding follow-up",
      summary:
        "The partner asked for the onboarding notes and final analytics contact by Friday.",
    },
    proposedFields: {
      title: "Send partner onboarding notes",
      description: "Share the onboarding notes and analytics contact.",
      priority: "normal",
      spaceKind: "work",
      projectId: null,
      dueDate: null,
    } satisfies SuggestionFields,
    reason: "The partner requested a concrete follow-up deliverable.",
    confidence: "0.860",
    fingerprint: "seed-gmail-partner-onboarding-notes-v1",
  },
  {
    sourceType: "gmail_summary",
    sourceReference: "seed:gmail:personal:health-check",
    sourceContext: {
      sender: "care@example.com",
      subject: "Annual health check reminder",
      summary:
        "The annual preventive health check is due and appointment slots are available this month.",
    },
    proposedFields: {
      title: "Book annual health check",
      description: "Choose an appointment slot for the annual health check.",
      priority: "normal",
      spaceKind: "personal",
      projectId: null,
      dueDate: null,
    } satisfies SuggestionFields,
    reason: "A time-bound personal appointment reminder was received.",
    confidence: "0.810",
    fingerprint: "seed-gmail-personal-health-check-v1",
  },
] as const;

async function ensureSeedSuggestions(ownerId: string) {
  await getDb()
    .insert(taskSuggestions)
    .values(seededSuggestions.map((suggestion) => ({ ownerId, ...suggestion })))
    .onConflictDoNothing();
}

function normalizeFields(value: Record<string, unknown>): SuggestionFields {
  return {
    title: typeof value.title === "string" ? value.title : "Untitled task",
    description: typeof value.description === "string" ? value.description : "",
    priority:
      value.priority === "low" ||
      value.priority === "high" ||
      value.priority === "urgent"
        ? value.priority
        : "normal",
    spaceKind: value.spaceKind === "personal" ? "personal" : "work",
    projectId: typeof value.projectId === "string" ? value.projectId : null,
    dueDate: typeof value.dueDate === "string" ? value.dueDate : null,
  };
}

export async function getSuggestionReviewData(
  ownerId: string,
  now = new Date(),
): Promise<SuggestionReviewData> {
  await ensureSeedSuggestions(ownerId);
  const db = getDb();
  const [suggestionRows, projectRows] = await Promise.all([
    db
      .select({
        id: taskSuggestions.id,
        sourceType: taskSuggestions.sourceType,
        sourceReference: taskSuggestions.sourceReference,
        sourceContext: taskSuggestions.sourceContext,
        proposedFields: taskSuggestions.proposedFields,
        reason: taskSuggestions.reason,
        confidence: taskSuggestions.confidence,
        state: taskSuggestions.state,
        fingerprint: taskSuggestions.fingerprint,
        snoozedUntil: taskSuggestions.snoozedUntil,
      })
      .from(taskSuggestions)
      .where(
        and(
          eq(taskSuggestions.ownerId, ownerId),
          or(
            eq(taskSuggestions.state, "pending"),
            and(
              eq(taskSuggestions.state, "snoozed"),
              lte(taskSuggestions.snoozedUntil, now),
            ),
          ),
        ),
      )
      .orderBy(asc(taskSuggestions.createdAt)),
    db
      .select({
        id: projects.id,
        name: projects.name,
        spaceKind: spaces.kind,
      })
      .from(projects)
      .innerJoin(spaces, eq(projects.spaceId, spaces.id))
      .where(and(eq(projects.ownerId, ownerId), isNull(projects.archivedAt)))
      .orderBy(asc(projects.name)),
  ]);

  return {
    projects: projectRows,
    suggestions: suggestionRows.map((suggestion): TaskSuggestionView => ({
      ...suggestion,
      confidence: Number(suggestion.confidence),
      state: suggestion.state === "snoozed" ? "snoozed" : "pending",
      proposedFields: normalizeFields(suggestion.proposedFields),
      snoozedUntil: suggestion.snoozedUntil?.toISOString() ?? null,
    })),
  };
}
