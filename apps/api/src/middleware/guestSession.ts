import type { MiddlewareHandler } from 'hono';
import { z } from 'zod';
import { generateUuidV7 } from '../db/client.js';
import type { ISessionRepository } from '../repositories/index.js';

const UuidSchema = z.string().uuid();

export interface GuestSessionVariables {
  guestId: string;
}

export function createGuestSessionMiddleware(
  sessions: ISessionRepository
): MiddlewareHandler<{ Variables: GuestSessionVariables }> {
  return async (c, next) => {
    const rawHeader = c.req.header('x-guest-id');
    const parsed = UuidSchema.safeParse(rawHeader);
    const guestId = parsed.success ? parsed.data : generateUuidV7();

    await sessions.ensureGuestSession(guestId);
    c.set('guestId', guestId);
    c.header('X-Guest-Id', guestId);

    await next();
  };
}
