CREATE TABLE "td_suggestion_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"suggestion_id" uuid NOT NULL,
	"actor_user_id" uuid,
	"event_type" text NOT NULL,
	"previous_state" "suggestion_state" NOT NULL,
	"next_state" "suggestion_state" NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "td_task_suggestions" ADD COLUMN "duplicate_of_task_id" uuid;--> statement-breakpoint
ALTER TABLE "td_task_suggestions" ADD COLUMN "duplicate_reason" text;--> statement-breakpoint
ALTER TABLE "td_suggestion_events" ADD CONSTRAINT "td_suggestion_events_owner_id_td_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."td_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "td_suggestion_events" ADD CONSTRAINT "td_suggestion_events_suggestion_id_td_task_suggestions_id_fk" FOREIGN KEY ("suggestion_id") REFERENCES "public"."td_task_suggestions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "td_suggestion_events" ADD CONSTRAINT "td_suggestion_events_actor_user_id_td_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."td_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "td_suggestion_events_owner_suggestion_created_idx" ON "td_suggestion_events" USING btree ("owner_id","suggestion_id","created_at");--> statement-breakpoint
ALTER TABLE "td_task_suggestions" ADD CONSTRAINT "td_task_suggestions_duplicate_of_task_id_td_tasks_id_fk" FOREIGN KEY ("duplicate_of_task_id") REFERENCES "public"."td_tasks"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "public"."td_suggestion_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "td_suggestion_events_owner_all"
ON "public"."td_suggestion_events" FOR ALL TO authenticated
USING ((select auth.uid()) = owner_id)
WITH CHECK ((select auth.uid()) = owner_id);
