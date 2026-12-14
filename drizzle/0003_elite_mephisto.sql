ALTER TABLE "educations" ADD COLUMN "is_current" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "educations" ADD COLUMN "logo_url" varchar(512);--> statement-breakpoint
ALTER TABLE "work_experiences" ADD COLUMN "logo_url" varchar(512);