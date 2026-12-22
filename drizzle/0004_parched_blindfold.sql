CREATE TABLE "gallery_photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_by_id" uuid NOT NULL,
	"title" varchar(160) NOT NULL,
	"category" varchar(80) DEFAULT 'Kegiatan' NOT NULL,
	"caption" text,
	"location" varchar(140),
	"taken_at" varchar(60),
	"image_url" varchar(1024) NOT NULL,
	"aspect_ratio" varchar(16) DEFAULT '4:3' NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "gallery_photos" ADD CONSTRAINT "gallery_photos_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "gallery_photos_published_sort_idx" ON "gallery_photos" USING btree ("is_published","sort_order");