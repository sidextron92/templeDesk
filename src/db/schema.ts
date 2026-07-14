import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const membershipRole = pgEnum("membership_role", ["member", "admin"]);
export const spaceKind = pgEnum("space_kind", ["work", "personal"]);
export const taskStatus = pgEnum("task_status", [
  "inbox",
  "next",
  "in_progress",
  "waiting",
  "done",
]);
export const taskPriority = pgEnum("task_priority", [
  "low",
  "normal",
  "high",
  "urgent",
]);
export const suggestionState = pgEnum("suggestion_state", [
  "pending",
  "accepted",
  "rejected",
  "snoozed",
  "expired",
]);
export const runStatus = pgEnum("run_status", [
  "pending",
  "running",
  "succeeded",
  "failed",
]);
export const validationStatus = pgEnum("validation_status", [
  "pending",
  "valid",
  "invalid",
]);

const timestamps = () => ({
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const users = pgTable(
  "td_users",
  {
    id: uuid("id").primaryKey(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    imageUrl: text("image_url"),
    preferences: jsonb("preferences")
      .$type<Record<string, unknown>>()
      .default({}),
    ...timestamps(),
  },
  (table) => [uniqueIndex("td_users_email_unique").on(table.email)],
);

export const memberships = pgTable(
  "td_memberships",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    organizationKey: text("organization_key").notNull(),
    role: membershipRole("role").default("member").notNull(),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("td_memberships_user_organization_unique").on(
      table.userId,
      table.organizationKey,
    ),
  ],
);

export const spaces = pgTable(
  "td_spaces",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    kind: spaceKind("kind").notNull(),
    color: text("color").notNull(),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("td_spaces_owner_kind_unique").on(table.ownerId, table.kind),
  ],
);

export const projects = pgTable(
  "td_projects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    spaceId: uuid("space_id")
      .notNull()
      .references(() => spaces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    color: text("color").notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    ...timestamps(),
  },
  (table) => [
    index("td_projects_owner_space_idx").on(table.ownerId, table.spaceId),
  ],
);

export const tasks = pgTable(
  "td_tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    spaceId: uuid("space_id")
      .notNull()
      .references(() => spaces.id, { onDelete: "restrict" }),
    projectId: uuid("project_id").references(() => projects.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    description: text("description"),
    status: taskStatus("status").default("inbox").notNull(),
    priority: taskPriority("priority").default("normal").notNull(),
    tags: jsonb("tags").$type<string[]>().default([]).notNull(),
    dueAt: timestamp("due_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    creationSource: text("creation_source").default("manual").notNull(),
    position: integer("position").default(0).notNull(),
    isFocus: boolean("is_focus").default(false).notNull(),
    ...timestamps(),
  },
  (table) => [
    index("td_tasks_owner_status_idx").on(table.ownerId, table.status),
    index("td_tasks_owner_due_idx").on(table.ownerId, table.dueAt),
  ],
);

export const taskChecklistItems = pgTable(
  "td_task_checklist_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    taskId: uuid("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    position: integer("position").notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("td_task_checklist_items_task_position_unique").on(
      table.taskId,
      table.position,
    ),
    index("td_task_checklist_items_owner_task_idx").on(
      table.ownerId,
      table.taskId,
    ),
  ],
);

export const taskEvents = pgTable(
  "td_task_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    taskId: uuid("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    actorUserId: uuid("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    eventType: text("event_type").notNull(),
    payload: jsonb("payload")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("td_task_events_owner_task_created_idx").on(
      table.ownerId,
      table.taskId,
      table.createdAt,
    ),
  ],
);

export const recurrenceRules = pgTable(
  "td_recurrence_rules",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    taskId: uuid("task_id")
      .notNull()
      .references(() => tasks.id, { onDelete: "cascade" }),
    frequency: text("frequency").notNull(),
    interval: integer("interval").default(1).notNull(),
    weekdays: jsonb("weekdays").$type<number[]>().default([]).notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    nextOccurrenceAt: timestamp("next_occurrence_at", {
      withTimezone: true,
    }).notNull(),
    lastGeneratedAt: timestamp("last_generated_at", { withTimezone: true }),
    isActive: boolean("is_active").default(true).notNull(),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("td_recurrence_rules_task_unique").on(table.taskId),
    index("td_recurrence_rules_due_idx").on(
      table.ownerId,
      table.isActive,
      table.nextOccurrenceAt,
    ),
  ],
);

export const recurrenceOccurrences = pgTable(
  "td_recurrence_occurrences",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    ruleId: uuid("rule_id")
      .notNull()
      .references(() => recurrenceRules.id, { onDelete: "cascade" }),
    generatedTaskId: uuid("generated_task_id").references(() => tasks.id, {
      onDelete: "set null",
    }),
    scheduledFor: timestamp("scheduled_for", { withTimezone: true }).notNull(),
    createdAt: timestamps().createdAt,
  },
  (table) => [
    uniqueIndex("td_recurrence_occurrences_rule_scheduled_unique").on(
      table.ruleId,
      table.scheduledFor,
    ),
    index("td_recurrence_occurrences_owner_created_idx").on(
      table.ownerId,
      table.createdAt,
    ),
  ],
);

export const taskSuggestions = pgTable(
  "td_task_suggestions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sourceType: text("source_type").notNull(),
    sourceReference: text("source_reference").notNull(),
    sourceContext: jsonb("source_context")
      .$type<Record<string, unknown>>()
      .notNull(),
    proposedFields: jsonb("proposed_fields")
      .$type<Record<string, unknown>>()
      .notNull(),
    reason: text("reason").notNull(),
    confidence: numeric("confidence", { precision: 4, scale: 3 }).notNull(),
    state: suggestionState("state").default("pending").notNull(),
    fingerprint: text("fingerprint").notNull(),
    snoozedUntil: timestamp("snoozed_until", { withTimezone: true }),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    decidedBy: uuid("decided_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdTaskId: uuid("created_task_id").references(() => tasks.id, {
      onDelete: "set null",
    }),
    duplicateOfTaskId: uuid("duplicate_of_task_id").references(() => tasks.id, {
      onDelete: "set null",
    }),
    duplicateReason: text("duplicate_reason"),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("td_task_suggestions_owner_fingerprint_unique").on(
      table.ownerId,
      table.fingerprint,
    ),
    index("td_task_suggestions_owner_state_idx").on(table.ownerId, table.state),
  ],
);

export const suggestionEvents = pgTable(
  "td_suggestion_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    suggestionId: uuid("suggestion_id")
      .notNull()
      .references(() => taskSuggestions.id, { onDelete: "cascade" }),
    actorUserId: uuid("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    eventType: text("event_type").notNull(),
    previousState: suggestionState("previous_state").notNull(),
    nextState: suggestionState("next_state").notNull(),
    payload: jsonb("payload")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("td_suggestion_events_owner_suggestion_created_idx").on(
      table.ownerId,
      table.suggestionId,
      table.createdAt,
    ),
  ],
);

export const communicationSummaries = pgTable(
  "td_communication_summaries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    schemaVersion: text("schema_version").notNull(),
    sourceType: text("source_type").notNull(),
    externalId: text("external_id").notNull(),
    sourceAccount: text("source_account"),
    conversationId: text("conversation_id"),
    title: text("title"),
    summary: text("summary").notNull(),
    participants: jsonb("participants").$type<string[]>().default([]).notNull(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
    capturedAt: timestamp("captured_at", { withTimezone: true }).notNull(),
    sourceUrl: text("source_url"),
    metadata: jsonb("metadata")
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    contentHash: text("content_hash").notNull(),
    processingStatus: text("processing_status").default("pending").notNull(),
    processingAttempts: integer("processing_attempts").default(0).notNull(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    lastError: text("last_error"),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex("td_communication_summaries_owner_source_external_unique").on(
      table.ownerId,
      table.sourceType,
      table.externalId,
    ),
    index("td_communication_summaries_processing_idx").on(
      table.processingStatus,
      table.capturedAt,
    ),
    index("td_communication_summaries_owner_occurred_idx").on(
      table.ownerId,
      table.occurredAt,
    ),
  ],
);

export const jobRuns = pgTable(
  "td_job_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    jobKey: text("job_key").notNull(),
    status: runStatus("status").default("pending").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    attempt: integer("attempt").default(1).notNull(),
    errorCode: text("error_code"),
    errorMessage: text("error_message"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
    createdAt: timestamps().createdAt,
  },
  (table) => [
    index("td_job_runs_job_created_idx").on(table.jobKey, table.createdAt),
  ],
);

export const aiRuns = pgTable(
  "td_ai_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id").references(() => users.id, {
      onDelete: "set null",
    }),
    jobRunId: uuid("job_run_id").references(() => jobRuns.id, {
      onDelete: "set null",
    }),
    provider: text("provider").notNull(),
    model: text("model").notNull(),
    promptVersion: text("prompt_version").notNull(),
    inputReferences: jsonb("input_references").$type<string[]>().default([]),
    latencyMs: integer("latency_ms"),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    costUsd: numeric("cost_usd", { precision: 10, scale: 6 }),
    validationStatus: validationStatus("validation_status")
      .default("pending")
      .notNull(),
    createdAt: timestamps().createdAt,
  },
  (table) => [
    index("td_ai_runs_owner_created_idx").on(table.ownerId, table.createdAt),
  ],
);

export const metricSnapshots = pgTable(
  "td_metric_snapshots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationKey: text("organization_key").notNull(),
    metricKey: text("metric_key").notNull(),
    value: numeric("value", { precision: 18, scale: 4 }).notNull(),
    dimensions: jsonb("dimensions")
      .$type<Record<string, string>>()
      .default({})
      .notNull(),
    periodStart: timestamp("period_start", { withTimezone: true }).notNull(),
    periodEnd: timestamp("period_end", { withTimezone: true }).notNull(),
    source: text("source").notNull(),
    refreshedAt: timestamp("refreshed_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    createdAt: timestamps().createdAt,
  },
  (table) => [
    index("td_metric_snapshots_lookup_idx").on(
      table.organizationKey,
      table.metricKey,
      table.periodEnd,
    ),
    index("td_metric_snapshots_dimensions_gin_idx").using(
      "gin",
      table.dimensions,
    ),
  ],
);
