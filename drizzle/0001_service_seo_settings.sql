CREATE TABLE "service_seo_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"package_id" uuid,
	"title" varchar(120),
	"description" varchar(320),
	"image_url" varchar(512),
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "service_seo_settings_package_unique" UNIQUE NULLS NOT DISTINCT("package_id")
);
--> statement-breakpoint
ALTER TABLE "service_seo_settings" ADD CONSTRAINT "service_seo_settings_package_id_service_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."service_packages"("id") ON DELETE cascade ON UPDATE no action;