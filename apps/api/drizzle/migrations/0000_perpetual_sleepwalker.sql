CREATE TABLE "anonymous_sessions" (
	"guest_id" uuid PRIMARY KEY NOT NULL,
	"migrated_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "level_specs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"source_hash" varchar(64) NOT NULL,
	"schema_version" integer DEFAULT 1 NOT NULL,
	"skill" varchar(20) NOT NULL,
	"target_band" varchar(10) DEFAULT '6.5' NOT NULL,
	"spec_json" jsonb NOT NULL,
	"is_public_sample" boolean DEFAULT false NOT NULL,
	"hit_count" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "llm_usage_logs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"request_id" varchar(64) NOT NULL,
	"endpoint" varchar(50) NOT NULL,
	"model" varchar(50) NOT NULL,
	"input_tokens" integer NOT NULL,
	"output_tokens" integer NOT NULL,
	"cost_usd" numeric(10, 6) NOT NULL,
	"latency_ms" integer NOT NULL,
	"cache_hit" boolean DEFAULT false NOT NULL,
	"ip_hash" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "source_hash_schema_version_idx" ON "level_specs" USING btree ("source_hash","schema_version");--> statement-breakpoint
CREATE INDEX "llm_logs_created_at_idx" ON "llm_usage_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "llm_logs_ip_hash_idx" ON "llm_usage_logs" USING btree ("ip_hash");