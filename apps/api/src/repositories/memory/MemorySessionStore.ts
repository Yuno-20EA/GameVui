import type { AnonymousSessionRow } from '../../db/schema/sessions.js';
import type { ISessionRepository } from '../contracts.js';

export class MemorySessionStore implements ISessionRepository {
  private readonly sessions = new Map<string, AnonymousSessionRow>();

  public ensureGuestSession(guestId: string): Promise<AnonymousSessionRow> {
    const existing = this.sessions.get(guestId);
    const now = new Date();
    const row: AnonymousSessionRow = existing
      ? { ...existing, lastSeenAt: now }
      : { guestId, migratedUserId: null, createdAt: now, lastSeenAt: now };
    this.sessions.set(guestId, row);
    return Promise.resolve(row);
  }

  public findByGuestId(guestId: string): Promise<AnonymousSessionRow | null> {
    return Promise.resolve(this.sessions.get(guestId) ?? null);
  }
}
