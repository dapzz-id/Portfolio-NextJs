import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
  index,
  unique,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { GalleryImageItem } from "@/src/lib/gallery-options";
import type { stackBadgeTones } from "@/src/lib/stack-options";
import { serviceSeoLimits } from "@/src/lib/service-seo";

export const userRoleEnum = pgEnum("user_role", ["SUPER_ADMIN", "EDITOR"]);

export interface SocialLinkItem {
  platform: string;
  label: string;
  url: string;
}

export interface ManagedDomainItem {
  name: string;
  url: string;
}

export interface StackBadgeItem {
  name: string;
  tone: (typeof stackBadgeTones)[number];
}

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: varchar("email", { length: 255 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    role: userRoleEnum("role").default("EDITOR").notNull(),
    totpEnabled: boolean("totp_enabled").default(false).notNull(),
    totpSecretEncrypted: text("totp_secret_encrypted"),
    totpPendingSecretEncrypted: text("totp_pending_secret_encrypted"),
    failedLoginAttempts: integer("failed_login_attempts").default(0).notNull(),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("users_email_unique_idx").on(table.email)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    mfaVerified: boolean("mfa_verified").default(false).notNull(),
    ipAddress: varchar("ip_address", { length: 64 }).notNull(),
    userAgent: varchar("user_agent", { length: 512 }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("sessions_token_hash_unique_idx").on(table.tokenHash),
    index("sessions_user_id_idx").on(table.userId),
    index("sessions_expires_at_idx").on(table.expiresAt),
  ],
);

export const recoveryCodes = pgTable(
  "recovery_codes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    codeHash: varchar("code_hash", { length: 64 }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("recovery_codes_user_id_idx").on(table.userId)],
);

export const securityAuditLogs = pgTable(
  "security_audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    event: varchar("event", { length: 80 }).notNull(),
    ipAddress: varchar("ip_address", { length: 64 }).notNull(),
    requestId: varchar("request_id", { length: 64 }).notNull(),
    metadata: jsonb("metadata").$type<Record<string, string | number | boolean | null>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("security_audit_logs_created_at_idx").on(table.createdAt),
    index("security_audit_logs_event_idx").on(table.event),
  ],
);

export const siteProfiles = pgTable("site_profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  ownerId: uuid("owner_id")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  profileKey: varchar("profile_key", { length: 32 }).default("primary").notNull().unique(),
  fullName: varchar("full_name", { length: 120 }).notNull(),
  headline: varchar("headline", { length: 180 }).notNull(),
  subheadline: varchar("subheadline", { length: 280 }).notNull(),
  bio: text("bio").notNull(),
  location: varchar("location", { length: 120 }).notNull(),
  availabilityText: varchar("availability_text", { length: 140 }).notNull(),
  isAvailable: boolean("is_available").default(true).notNull(),
  yearsExperience: integer("years_experience").default(3).notNull(),
  avatarUrl: varchar("avatar_url", { length: 512 }).notNull(),
  cvUrl: varchar("cv_url", { length: 512 }),
  whatsappNumber: varchar("whatsapp_number", { length: 32 }).default("").notNull(),
  whatsappGreeting: varchar("whatsapp_greeting", { length: 280 }).notNull(),
  emailPublic: varchar("email_public", { length: 255 }).notNull(),
  socialLinks: jsonb("social_links").$type<SocialLinkItem[]>().default([]).notNull(),
  managedDomains: jsonb("managed_domains").$type<ManagedDomainItem[]>().default([]).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const servicePackages = pgTable(
  "service_packages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    slug: varchar("slug", { length: 120 }).notNull(),
    name: varchar("name", { length: 140 }).notNull(),
    tagline: varchar("tagline", { length: 220 }).notNull(),
    category: varchar("category", { length: 80 }).notNull(),
    priceLabel: varchar("price_label", { length: 100 }).notNull(),
    estimatedDuration: varchar("estimated_duration", { length: 80 }).notNull(),
    description: text("description").notNull(),
    features: jsonb("features").$type<string[]>().default([]).notNull(),
    techHighlights: jsonb("tech_highlights").$type<string[]>().default([]).notNull(),
    whatsappTemplate: text("whatsapp_template").notNull(),
    badgeText: varchar("badge_text", { length: 60 }),
    isHighlighted: boolean("is_highlighted").default(false).notNull(),
    isPublished: boolean("is_published").default(true).notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("service_packages_slug_unique_idx").on(table.slug),
    index("service_packages_published_sort_idx").on(table.isPublished, table.sortOrder),
  ],
);

export const serviceSeoSettings = pgTable(
  "service_seo_settings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    packageId: uuid("package_id").references(() => servicePackages.id, { onDelete: "cascade" }),
    title: varchar("title", { length: serviceSeoLimits.title }),
    description: varchar("description", { length: serviceSeoLimits.description }),
    imageUrl: varchar("image_url", { length: serviceSeoLimits.imageUrl }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [unique("service_seo_settings_package_unique").on(table.packageId).nullsNotDistinct()],
);

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    title: varchar("title", { length: 160 }).notNull(),
    category: varchar("category", { length: 100 }).notNull(),
    status: varchar("status", { length: 40 }).default("PRODUCTION").notNull(),
    summary: text("summary").notNull(),
    impactMetric: varchar("impact_metric", { length: 160 }),
    techStack: jsonb("tech_stack").$type<string[]>().default([]).notNull(),
    gradient: varchar("gradient", { length: 100 }).notNull(),
    thumbnailUrl: varchar("thumbnail_url", { length: 512 }),
    githubUrl: varchar("github_url", { length: 512 }),
    liveDemoUrl: varchar("live_demo_url", { length: 512 }),
    isFeatured: boolean("is_featured").default(true).notNull(),
    isPublished: boolean("is_published").default(true).notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("projects_published_sort_idx").on(table.isPublished, table.sortOrder)],
);

export const techStacks = pgTable(
  "tech_stacks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    title: varchar("title", { length: 120 }).notNull(),
    description: text("description").notNull(),
    gradient: varchar("gradient", { length: 100 }).notNull(),
    items: jsonb("items").$type<StackBadgeItem[]>().default([]).notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("tech_stacks_sort_idx").on(table.sortOrder)],
);

export const certifications = pgTable(
  "certifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    title: varchar("title", { length: 200 }).notNull(),
    issuer: varchar("issuer", { length: 140 }).notNull(),
    issuedYear: varchar("issued_year", { length: 20 }).notNull(),
    description: text("description").notNull(),
    imageUrl: varchar("image_url", { length: 1024 }).notNull(),
    credentialUrl: varchar("credential_url", { length: 1024 }),
    accent: varchar("accent", { length: 32 }).default("blue").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("certifications_sort_idx").on(table.sortOrder)],
);

export const educations = pgTable(
  "educations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    institution: varchar("institution", { length: 180 }).notNull(),
    highlight: varchar("highlight", { length: 160 }).notNull(),
    period: varchar("period", { length: 60 }).notNull(),
    isCurrent: boolean("is_current").default(false).notNull(),
    logoUrl: varchar("logo_url", { length: 512 }),
    description: text("description").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("educations_sort_idx").on(table.sortOrder)],
);

export const workExperiences = pgTable(
  "work_experiences",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    roleTitle: varchar("role_title", { length: 160 }).notNull(),
    companyName: varchar("company_name", { length: 160 }).notNull(),
    employmentType: varchar("employment_type", { length: 32 }).default("FULL_TIME").notNull(),
    location: varchar("location", { length: 140 }).notNull(),
    period: varchar("period", { length: 80 }).notNull(),
    isCurrent: boolean("is_current").default(false).notNull(),
    summary: text("summary").notNull(),
    highlights: jsonb("highlights").$type<string[]>().default([]).notNull(),
    techStack: jsonb("tech_stack").$type<string[]>().default([]).notNull(),
    companyUrl: varchar("company_url", { length: 512 }),
    logoUrl: varchar("logo_url", { length: 512 }),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("work_experiences_sort_idx").on(table.sortOrder)],
);

export const galleryPhotos = pgTable(
  "gallery_photos",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    title: varchar("title", { length: 160 }).notNull(),
    category: varchar("category", { length: 80 }).default("Kegiatan").notNull(),
    caption: text("caption"),
    location: varchar("location", { length: 140 }),
    takenAt: varchar("taken_at", { length: 60 }),
    imageUrl: varchar("image_url", { length: 1024 }).notNull(),
    aspectRatio: varchar("aspect_ratio", { length: 16 }).default("4:3").notNull(),
    images: jsonb("images").$type<GalleryImageItem[]>().default([]).notNull(),
    isFeatured: boolean("is_featured").default(false).notNull(),
    isPublished: boolean("is_published").default(true).notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("gallery_photos_published_sort_idx").on(table.isPublished, table.sortOrder)],
);

export const uploadedAssets = pgTable(
  "uploaded_assets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    objectKey: varchar("object_key", { length: 512 }).notNull(),
    originalName: varchar("original_name", { length: 255 }).notNull(),
    mimeType: varchar("mime_type", { length: 100 }).notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    isPrivate: boolean("is_private").default(false).notNull(),
    publicUrl: varchar("public_url", { length: 1024 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uploaded_assets_object_key_unique_idx").on(table.objectKey),
    index("uploaded_assets_owner_id_idx").on(table.ownerId),
  ],
);

export const contactInquiries = pgTable(
  "contact_inquiries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    senderName: varchar("sender_name", { length: 120 }).notNull(),
    senderEmail: varchar("sender_email", { length: 255 }).notNull(),
    companyOrOrg: varchar("company_or_org", { length: 160 }),
    inquiryType: varchar("inquiry_type", { length: 60 }).notNull(),
    packageId: uuid("package_id").references(() => servicePackages.id, { onDelete: "set null" }),
    message: text("message").notNull(),
    isRead: boolean("is_read").default(false).notNull(),
    ipAddress: varchar("ip_address", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("contact_inquiries_created_at_idx").on(table.createdAt)],
);
