import type { LevelSpec } from '@ielts-quest/shared';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

/**
 * Validated LevelSpec cache table.
 * Unique composite index on (source_hash, schema_version) guarantees forward-compatible caching.
 */
export const levelSpecs = pgTable(
  'level_specs',
  {
    id: uuid('id').primaryKey(),
    sourceHash: varchar('source_hash', { length: 64 }).notNull(),
    schemaVersion: integer('schema_version').notNull().default(1),
    skill: varchar('skill', { length: 20 }).notNull(),
    targetBand: varchar('target_band', { length: 10 }).notNull().default('6.5'),
    specJson: jsonb('spec_json').$type<LevelSpec>().notNull(),
    isPublicSample: boolean('is_public_sample').notNull().default(false),
    hitCount: integer('hit_count').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('source_hash_schema_version_idx').on(
      table.sourceHash,
      table.schemaVersion
    ),
  ]
);

export type LevelSpecRow = typeof levelSpecs.$inferSelect;
export type NewLevelSpecRow = typeof levelSpecs.$inferInsert;
