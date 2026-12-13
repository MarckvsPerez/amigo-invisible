CREATE TABLE "assignments" (
	"giver_id" text PRIMARY KEY NOT NULL,
	"receiver_id" text NOT NULL,
	"revealed_at" timestamp with time zone,
	CONSTRAINT "assignments_receiver_id_unique" UNIQUE("receiver_id"),
	CONSTRAINT "assignments_not_self" CHECK ("assignments"."giver_id" <> "assignments"."receiver_id")
);
--> statement-breakpoint
CREATE TABLE "characters" (
	"id" text PRIMARY KEY NOT NULL,
	"code_hash" text,
	"code_rotated_at" timestamp with time zone,
	"linked_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "event_state" (
	"id" integer PRIMARY KEY NOT NULL,
	"draw_status" text DEFAULT 'pending' NOT NULL,
	"drawn_at" timestamp with time zone,
	"delivery_started_at" timestamp with time zone,
	CONSTRAINT "event_state_singleton" CHECK ("event_state"."id" = 1),
	CONSTRAINT "event_state_draw_status" CHECK ("event_state"."draw_status" in ('pending', 'done'))
);
--> statement-breakpoint
CREATE TABLE "login_attempts" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "login_attempts_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"character_id" text NOT NULL,
	"attempted_at" timestamp with time zone NOT NULL,
	"ok" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"character_id" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_giver_id_characters_id_fk" FOREIGN KEY ("giver_id") REFERENCES "public"."characters"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_receiver_id_characters_id_fk" FOREIGN KEY ("receiver_id") REFERENCES "public"."characters"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "login_attempts_character_time_idx" ON "login_attempts" USING btree ("character_id","attempted_at");--> statement-breakpoint
CREATE INDEX "sessions_character_idx" ON "sessions" USING btree ("character_id");