CREATE TYPE "public"."membership_role" AS ENUM('member', 'admin');--> statement-breakpoint
CREATE TYPE "public"."run_status" AS ENUM('pending', 'running', 'succeeded', 'failed');--> statement-breakpoint
CREATE TYPE "public"."space_kind" AS ENUM('work', 'personal');--> statement-breakpoint
CREATE TYPE "public"."suggestion_state" AS ENUM('pending', 'accepted', 'rejected', 'snoozed', 'expired');--> statement-breakpoint
CREATE TYPE "public"."task_priority" AS ENUM('low', 'normal', 'high', 'urgent');--> statement-breakpoint
CREATE TYPE "public"."task_status" AS ENUM('inbox', 'next', 'in_progress', 'waiting', 'done');--> statement-breakpoint
CREATE TYPE "public"."validation_status" AS ENUM('pending', 'valid', 'invalid');--> statement-breakpoint
CREATE TABLE "td_ai_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid,
	"job_run_id" uuid,
	"provider" text NOT NULL,
	"model" text NOT NULL,
	"prompt_version" text NOT NULL,
	"input_references" jsonb DEFAULT '[]'::jsonb,
	"latency_ms" integer,
	"input_tokens" integer,
	"output_tokens" integer,
	"cost_usd" numeric(10, 6),
	"validation_status" "validation_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "td_job_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"job_key" text NOT NULL,
	"status" "run_status" DEFAULT 'pending' NOT NULL,
	"started_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	"attempt" integer DEFAULT 1 NOT NULL,
	"error_code" text,
	"error_message" text,
	"metadata" jsonb DEFAULT '{}'::jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "td_memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"organization_key" text NOT NULL,
	"role" "membership_role" DEFAULT 'member' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "td_metric_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_key" text NOT NULL,
	"metric_key" text NOT NULL,
	"value" numeric(18, 4) NOT NULL,
	"dimensions" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"period_start" timestamp with time zone NOT NULL,
	"period_end" timestamp with time zone NOT NULL,
	"source" text NOT NULL,
	"refreshed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "td_projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"space_id" uuid NOT NULL,
	"name" text NOT NULL,
	"color" text NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "td_recurrence_rules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"task_id" uuid NOT NULL,
	"frequency" text NOT NULL,
	"interval" integer DEFAULT 1 NOT NULL,
	"weekdays" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	"next_occurrence_at" timestamp with time zone NOT NULL,
	"last_generated_at" timestamp with time zone,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "td_spaces" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"name" text NOT NULL,
	"kind" "space_kind" NOT NULL,
	"color" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "td_task_checklist_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"task_id" uuid NOT NULL,
	"title" text NOT NULL,
	"position" integer NOT NULL,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "td_task_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"task_id" uuid NOT NULL,
	"actor_user_id" uuid,
	"event_type" text NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "td_task_suggestions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"source_type" text NOT NULL,
	"source_reference" text NOT NULL,
	"source_context" jsonb NOT NULL,
	"proposed_fields" jsonb NOT NULL,
	"reason" text NOT NULL,
	"confidence" numeric(4, 3) NOT NULL,
	"state" "suggestion_state" DEFAULT 'pending' NOT NULL,
	"fingerprint" text NOT NULL,
	"snoozed_until" timestamp with time zone,
	"decided_at" timestamp with time zone,
	"decided_by" uuid,
	"created_task_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "td_tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"space_id" uuid NOT NULL,
	"project_id" uuid,
	"title" text NOT NULL,
	"description" text,
	"status" "task_status" DEFAULT 'inbox' NOT NULL,
	"priority" "task_priority" DEFAULT 'normal' NOT NULL,
	"tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"due_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"creation_source" text DEFAULT 'manual' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"is_focus" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "td_users" (
	"id" uuid PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"image_url" text,
	"preferences" jsonb DEFAULT '{}'::jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "td_ai_runs" ADD CONSTRAINT "td_ai_runs_owner_id_td_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."td_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "td_ai_runs" ADD CONSTRAINT "td_ai_runs_job_run_id_td_job_runs_id_fk" FOREIGN KEY ("job_run_id") REFERENCES "public"."td_job_runs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "td_memberships" ADD CONSTRAINT "td_memberships_user_id_td_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."td_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "td_projects" ADD CONSTRAINT "td_projects_owner_id_td_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."td_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "td_projects" ADD CONSTRAINT "td_projects_space_id_td_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."td_spaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "td_recurrence_rules" ADD CONSTRAINT "td_recurrence_rules_owner_id_td_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."td_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "td_recurrence_rules" ADD CONSTRAINT "td_recurrence_rules_task_id_td_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."td_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "td_spaces" ADD CONSTRAINT "td_spaces_owner_id_td_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."td_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "td_task_checklist_items" ADD CONSTRAINT "td_task_checklist_items_owner_id_td_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."td_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "td_task_checklist_items" ADD CONSTRAINT "td_task_checklist_items_task_id_td_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."td_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "td_task_events" ADD CONSTRAINT "td_task_events_owner_id_td_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."td_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "td_task_events" ADD CONSTRAINT "td_task_events_task_id_td_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."td_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "td_task_events" ADD CONSTRAINT "td_task_events_actor_user_id_td_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."td_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "td_task_suggestions" ADD CONSTRAINT "td_task_suggestions_owner_id_td_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."td_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "td_task_suggestions" ADD CONSTRAINT "td_task_suggestions_decided_by_td_users_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."td_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "td_task_suggestions" ADD CONSTRAINT "td_task_suggestions_created_task_id_td_tasks_id_fk" FOREIGN KEY ("created_task_id") REFERENCES "public"."td_tasks"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "td_tasks" ADD CONSTRAINT "td_tasks_owner_id_td_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."td_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "td_tasks" ADD CONSTRAINT "td_tasks_space_id_td_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."td_spaces"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "td_tasks" ADD CONSTRAINT "td_tasks_project_id_td_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."td_projects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "td_ai_runs_owner_created_idx" ON "td_ai_runs" USING btree ("owner_id","created_at");--> statement-breakpoint
CREATE INDEX "td_job_runs_job_created_idx" ON "td_job_runs" USING btree ("job_key","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "td_memberships_user_organization_unique" ON "td_memberships" USING btree ("user_id","organization_key");--> statement-breakpoint
CREATE INDEX "td_metric_snapshots_lookup_idx" ON "td_metric_snapshots" USING btree ("organization_key","metric_key","period_end");--> statement-breakpoint
CREATE INDEX "td_metric_snapshots_dimensions_gin_idx" ON "td_metric_snapshots" USING gin ("dimensions");--> statement-breakpoint
CREATE INDEX "td_projects_owner_space_idx" ON "td_projects" USING btree ("owner_id","space_id");--> statement-breakpoint
CREATE UNIQUE INDEX "td_recurrence_rules_task_unique" ON "td_recurrence_rules" USING btree ("task_id");--> statement-breakpoint
CREATE INDEX "td_recurrence_rules_due_idx" ON "td_recurrence_rules" USING btree ("owner_id","is_active","next_occurrence_at");--> statement-breakpoint
CREATE UNIQUE INDEX "td_spaces_owner_kind_unique" ON "td_spaces" USING btree ("owner_id","kind");--> statement-breakpoint
CREATE UNIQUE INDEX "td_task_checklist_items_task_position_unique" ON "td_task_checklist_items" USING btree ("task_id","position");--> statement-breakpoint
CREATE INDEX "td_task_checklist_items_owner_task_idx" ON "td_task_checklist_items" USING btree ("owner_id","task_id");--> statement-breakpoint
CREATE INDEX "td_task_events_owner_task_created_idx" ON "td_task_events" USING btree ("owner_id","task_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "td_task_suggestions_owner_fingerprint_unique" ON "td_task_suggestions" USING btree ("owner_id","fingerprint");--> statement-breakpoint
CREATE INDEX "td_task_suggestions_owner_state_idx" ON "td_task_suggestions" USING btree ("owner_id","state");--> statement-breakpoint
CREATE INDEX "td_tasks_owner_status_idx" ON "td_tasks" USING btree ("owner_id","status");--> statement-breakpoint
CREATE INDEX "td_tasks_owner_due_idx" ON "td_tasks" USING btree ("owner_id","due_at");--> statement-breakpoint
CREATE UNIQUE INDEX "td_users_email_unique" ON "td_users" USING btree ("email");