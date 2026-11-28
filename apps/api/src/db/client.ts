import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres, { type Sql } from 'postgres';
import { uuidv7 } from 'uuidv7';
import * as schema from './schema/index.js';

export type Database = PostgresJsDatabase<typeof schema>;

export interface DbConnection {
  readonly db: Database;
  readonly sql: Sql;
  close(): Promise<void>;
}

/**
 * Generates time-ordered UUIDv7 primary keys for PostgreSQL B-Tree efficiency.
 */
export function generateUuidV7(): string {
  return uuidv7();
}

/**
 * Creates a pooled PostgreSQL + Drizzle ORM connection.
 * Throws explicitly if DATABASE_URL is missing instead of failing silently.
 */
export function createDbConnection(connectionString: string): DbConnection {
  if (connectionString.trim().length === 0) {
    throw new Error('DATABASE_URL must be a non-empty PostgreSQL connection string.');
  }

  const sql = postgres(connectionString, {
    max: 10,
    idle_timeout: 20,
    connect_timeout: 10,
  });
  const db = drizzle(sql, { schema });

  return {
    db,
    sql,
    async close(): Promise<void> {
      await sql.end({ timeout: 5 });
    },
  };
}
