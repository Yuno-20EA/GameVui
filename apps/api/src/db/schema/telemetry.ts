import {
  boolean,
  index,
  integer,
  numeric,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

/**
 * Telemetry and cost audit log recorded for every LLM / level endpoint invocation.
 */
export const llmUsageLogs = pgTable(
  'llm_usage_logs',
  {
    id: uuid('id').primaryKey(),
    requestId: varchar('request_id', { length: 64 }).notNull(),
    endpoint: varchar('endpoint', { length: 50 }).notNull(),
    model: varchar('model', { length: 50 }).notNull(),
    inputTokens: integer('input_tokens').notNull(),
    outputTokens: integer('output_tokens').notNull(),
    costUsd: numeric('cost_usd', { precision: 10, scale: 6 }).notNull(),
    latencyMs: integer('latency_ms').notNull(),
    cacheHit: boolean('cache_hit').notNull().default(false),
    ipHash: varchar('ip_hash', { length: 64 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('llm_logs_created_at_idx').on(table.createdAt),
    index('llm_logs_ip_hash_idx').on(table.ipHash),
  ]
);

export type LlmUsageLogRow = typeof llmUsageLogs.$inferSelect;
export type NewLlmUsageLogRow = typeof llmUsageLogs.$inferInsert;
