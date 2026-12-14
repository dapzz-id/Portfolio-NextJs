CREATE TABLE "work_experiences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_by_id" uuid NOT NULL,
	"role_title" varchar(160) NOT NULL,
	"company_name" varchar(160) NOT NULL,
	"employment_type" varchar(32) DEFAULT 'FULL_TIME' NOT NULL,
	"location" varchar(140) NOT NULL,
	"period" varchar(80) NOT NULL,
	"is_current" boolean DEFAULT false NOT NULL,
	"summary" text NOT NULL,
	"highlights" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"tech_stack" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"company_url" varchar(512),
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "work_experiences" ADD CONSTRAINT "work_experiences_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "work_experiences_sort_idx" ON "work_experiences" USING btree ("sort_order");