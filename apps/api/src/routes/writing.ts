import { GradeWritingRequestSchema } from '@ielts-quest/shared';
import { Hono } from 'hono';
import { BadRequestError } from '../errors/index.js';
import type { RequestIdentityVariables } from '../middleware/rateLimit.js';
import type { WritingGraderService } from '../services/WritingGraderService.js';

export function createWritingRoute(
  grader: WritingGraderService
): Hono<{ Variables: RequestIdentityVariables }> {
  const router = new Hono<{ Variables: RequestIdentityVariables }>();

  router.post('/', async (c) => {
    let rawBody: unknown;
    try {
      rawBody = (await c.req.json()) as unknown;
    } catch {
      throw new BadRequestError('Request body must be valid JSON.');
    }

    const parsed = GradeWritingRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestError(
        'Invalid writing evaluation payload.',
        parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`)
      );
    }

    const result = await grader.grade(parsed.data, {
      requestId: c.get('requestId'),
      ipHash: c.get('ipHash'),
    });

    return c.json(result, 200);
  });

  return router;
}
