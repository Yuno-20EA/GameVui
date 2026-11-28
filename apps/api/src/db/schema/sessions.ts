import { pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';

/**
 * Anonymous guest sessions issued from v1 for seamless migration to `users` in v2.
 */
export const anonymousSessions = pgTable('anonymous_sessions', {
  guestId: uuid('guest_id').primaryKey(),
  migratedUserId: uuid('migrated_user_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
});

export type AnonymousSessionRow = typeof anonymousSessions.$inferSelect;
export type NewAnonymousSessionRow = typeof anonymousSessions.$inferInsert;
