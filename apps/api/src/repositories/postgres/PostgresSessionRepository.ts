import { eq } from 'drizzle-orm';
import type { Database } from '../../db/client.js';
import {
  anonymousSessions,
  type AnonymousSessionRow,
} from '../../db/schema/sessions.js';
import { AppDatabaseError } from '../../errors/index.js';
import type { ISessionRepository } from '../contracts.js';

export class PostgresSessionRepository implements ISessionRepository {
  private readonly db: Database;

  public constructor(db: Database) {
    this.db = db;
  }

  public async ensureGuestSession(guestId: string): Promise<AnonymousSessionRow> {
    try {
      const now = new Date();
      const rows = await this.db
        .insert(anonymousSessions)
        .values({
          guestId,
          createdAt: now,
          lastSeenAt: now,
        })
        .onConflictDoUpdate({
          target: anonymousSessions.guestId,
          set: { lastSeenAt: now },
        })
        .returning();

      const row = rows[0];
      if (!row) {
        throw new AppDatabaseError('DB_CONNECTION_ERROR', 'Failed to upsert guest session');
      }
      return row;
    } catch (err: unknown) {
      if (err instanceof AppDatabaseError) throw err;
      throw new AppDatabaseError('DB_CONNECTION_ERROR', 'Failed to ensure guest session', err);
    }
  }

  public async findByGuestId(guestId: string): Promise<AnonymousSessionRow | null> {
    try {
      const rows = await this.db
        .select()
        .from(anonymousSessions)
        .where(eq(anonymousSessions.guestId, guestId))
        .limit(1);
      return rows[0] ?? null;
    } catch (err: unknown) {
      throw new AppDatabaseError('DB_CONNECTION_ERROR', 'Failed to find guest session', err);
    }
  }
}
