CREATE TABLE "preview_notes" (
	"id" text PRIMARY KEY,
	"content" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "preview_notes_created_at_idx" ON "preview_notes" ("created_at");