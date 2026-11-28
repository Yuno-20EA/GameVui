import { createHash } from 'node:crypto';
import type { MiddlewareHandler } from 'hono';
import type { IRateLimiter } from '../adapters/index.js';
import { RateLimitError } from '../errors/index.js';

export interface RequestIdentityVariables {
  ipHash: string;
  requestId: string;
}

export function hashClientIp(rawIp: string, salt: string): string {
  return createHash('sha256').update(`${salt}:${rawIp}`).digest('hex');
}

export function createRateLimitMiddleware(
  limiter: IRateLimiter,
  ipHashSalt: string
): MiddlewareHandler<{ Variables: RequestIdentityVariables }> {
  return async (c, next) => {
    const forwardedFor = c.req.header('x-forwarded-for');
    const rawIp = forwardedFor?.split(',')[0]?.trim() || '127.0.0.1';
    const ipHash = hashClientIp(rawIp, ipHashSalt);
    const requestId = c.req.header('x-request-id') ?? crypto.randomUUID();

    c.set('ipHash', ipHash);
    c.set('requestId', requestId);

    const status = await limiter.consume(ipHash);
    c.header('X-RateLimit-Remaining', String(status.remaining));

    if (!status.allowed) {
      throw new RateLimitError();
    }

    await next();
  };
}
