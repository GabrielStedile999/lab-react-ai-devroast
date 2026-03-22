CREATE EXTENSION IF NOT EXISTS "pgcrypto";--> statement-breakpoint
CREATE TYPE "public"."diff_line_type" AS ENUM('context', 'added', 'removed');--> statement-breakpoint
CREATE TYPE "public"."finding_category" AS ENUM('correctness', 'security', 'performance', 'readability', 'maintainability', 'style', 'architecture', 'testing', 'praise', 'other');--> statement-breakpoint
CREATE TYPE "public"."finding_severity" AS ENUM('critical', 'warning', 'good');--> statement-breakpoint
CREATE TYPE "public"."llm_provider" AS ENUM('openai', 'anthropic', 'google', 'groq', 'mock');--> statement-breakpoint
CREATE TYPE "public"."programming_language" AS ENUM('javascript', 'typescript', 'tsx', 'jsx', 'python', 'java', 'go', 'rust', 'sql', 'json', 'yaml', 'bash', 'html', 'css', 'diff', 'plaintext');--> statement-breakpoint
CREATE TYPE "public"."roast_mode" AS ENUM('honest', 'full_roast');--> statement-breakpoint
CREATE TYPE "public"."roast_report_status" AS ENUM('pending', 'processing', 'completed', 'failed');--> statement-breakpoint
CREATE TYPE "public"."roast_verdict" AS ENUM('needs_serious_help', 'rough', 'salvageable', 'solid', 'surprisingly_clean');--> statement-breakpoint
CREATE TYPE "public"."roast_visibility" AS ENUM('private', 'public', 'unlisted');--> statement-breakpoint
CREATE TYPE "public"."submission_input_method" AS ENUM('paste', 'typed', 'imported');--> statement-breakpoint
CREATE TABLE "roast_diff_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"report_id" uuid NOT NULL,
	"line_type" "diff_line_type" NOT NULL,
	"old_line_number" integer,
	"new_line_number" integer,
	"content" text NOT NULL,
	"order_index" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "roast_diff_lines_reportId_orderIndex_unique" UNIQUE("report_id","order_index")
);
--> statement-breakpoint
CREATE TABLE "roast_findings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"report_id" uuid NOT NULL,
	"severity" "finding_severity" NOT NULL,
	"category" "finding_category" NOT NULL,
	"title" varchar(160) NOT NULL,
	"description" text NOT NULL,
	"order_index" integer NOT NULL,
	"start_line" integer,
	"end_line" integer,
	"start_column" integer,
	"end_column" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "roast_findings_reportId_orderIndex_unique" UNIQUE("report_id","order_index")
);
--> statement-breakpoint
CREATE TABLE "roast_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"submission_id" uuid NOT NULL,
	"status" "roast_report_status" DEFAULT 'pending' NOT NULL,
	"score" numeric(3, 1),
	"verdict" "roast_verdict",
	"summary" text,
	"short_headline" varchar(160),
	"improved_code" text,
	"share_slug" varchar(80),
	"provider" "llm_provider",
	"model" varchar(80),
	"provider_payload" jsonb,
	"error_message" text,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "roast_reports_shareSlug_unique" UNIQUE("share_slug")
);
--> statement-breakpoint
CREATE TABLE "roast_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"public_id" varchar(32) NOT NULL,
	"source_code" text NOT NULL,
	"language" "programming_language" NOT NULL,
	"mode" "roast_mode" NOT NULL,
	"input_method" "submission_input_method" DEFAULT 'paste' NOT NULL,
	"line_count" integer NOT NULL,
	"char_count" integer NOT NULL,
	"source_hash" varchar(64) NOT NULL,
	"visibility" "roast_visibility" DEFAULT 'private' NOT NULL,
	"author_name" varchar(80),
	"session_id" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "roast_submissions_publicId_unique" UNIQUE("public_id")
);
--> statement-breakpoint
ALTER TABLE "roast_diff_lines" ADD CONSTRAINT "roast_diff_lines_report_id_roast_reports_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."roast_reports"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roast_findings" ADD CONSTRAINT "roast_findings_report_id_roast_reports_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."roast_reports"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roast_reports" ADD CONSTRAINT "roast_reports_submission_id_roast_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."roast_submissions"("id") ON DELETE cascade ON UPDATE no action;
