CREATE TABLE "td_recurrence_occurrences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"rule_id" uuid NOT NULL,
	"generated_task_id" uuid,
	"scheduled_for" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "td_recurrence_occurrences" ADD CONSTRAINT "td_recurrence_occurrences_owner_id_td_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."td_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "td_recurrence_occurrences" ADD CONSTRAINT "td_recurrence_occurrences_rule_id_td_recurrence_rules_id_fk" FOREIGN KEY ("rule_id") REFERENCES "public"."td_recurrence_rules"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "td_recurrence_occurrences" ADD CONSTRAINT "td_recurrence_occurrences_generated_task_id_td_tasks_id_fk" FOREIGN KEY ("generated_task_id") REFERENCES "public"."td_tasks"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "td_recurrence_occurrences_rule_scheduled_unique" ON "td_recurrence_occurrences" USING btree ("rule_id","scheduled_for");--> statement-breakpoint
CREATE INDEX "td_recurrence_occurrences_owner_created_idx" ON "td_recurrence_occurrences" USING btree ("owner_id","created_at");--> statement-breakpoint
ALTER TABLE "public"."td_recurrence_occurrences" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "td_recurrence_occurrences_owner_all"
ON "public"."td_recurrence_occurrences" FOR ALL TO authenticated
USING ((select auth.uid()) = owner_id)
WITH CHECK ((select auth.uid()) = owner_id);
