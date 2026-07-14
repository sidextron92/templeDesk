CREATE TABLE "td_communication_summaries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"schema_version" text NOT NULL,
	"source_type" text NOT NULL,
	"external_id" text NOT NULL,
	"source_account" text,
	"conversation_id" text,
	"title" text,
	"summary" text NOT NULL,
	"participants" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL,
	"captured_at" timestamp with time zone NOT NULL,
	"source_url" text,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"content_hash" text NOT NULL,
	"processing_status" text DEFAULT 'pending' NOT NULL,
	"processing_attempts" integer DEFAULT 0 NOT NULL,
	"processed_at" timestamp with time zone,
	"last_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "td_communication_summaries" ADD CONSTRAINT "td_communication_summaries_owner_id_td_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."td_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "td_communication_summaries_owner_source_external_unique" ON "td_communication_summaries" USING btree ("owner_id","source_type","external_id");--> statement-breakpoint
CREATE INDEX "td_communication_summaries_processing_idx" ON "td_communication_summaries" USING btree ("processing_status","captured_at");--> statement-breakpoint
CREATE INDEX "td_communication_summaries_owner_occurred_idx" ON "td_communication_summaries" USING btree ("owner_id","occurred_at");--> statement-breakpoint
ALTER TABLE "public"."td_communication_summaries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "td_communication_summaries_owner_select"
ON "public"."td_communication_summaries" FOR SELECT TO authenticated
USING ((select auth.uid()) = owner_id);
