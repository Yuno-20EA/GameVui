import { SpeakingTurnRequestSchema } from '@ielts-quest/shared';
import { Hono } from 'hono';
import { streamSSE } from 'hono/streaming';
import { BadRequestError } from '../errors/index.js';
import type { RequestIdentityVariables } from '../middleware/rateLimit.js';
import type { SpeakingTurnService } from '../services/SpeakingTurnService.js';

export function createSpeakingRoute(
  speakingService: SpeakingTurnService
): Hono<{ Variables: RequestIdentityVariables }> {
  const router = new Hono<{ Variables: RequestIdentityVariables }>();

  router.post('/turn', async (c) => {
    let rawBody: unknown;
    try {
      rawBody = (await c.req.json()) as unknown;
    } catch {
      throw new BadRequestError('Request body must be valid JSON.');
    }

    const parsed = SpeakingTurnRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestError(
        'Invalid speaking turn payload.',
        parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`)
      );
    }

    const response = await speakingService.processTurn(parsed.data, {
      requestId: c.get('requestId'),
      ipHash: c.get('ipHash'),
    });

    const accept = c.req.header('accept') ?? '';
    if (accept.includes('text/event-stream')) {
      return streamSSE(c, async (stream) => {
        const sentences = response.examinerReply
          .split(/(?<=[.!?])\s+/)
          .filter(Boolean);
        for (const sentence of sentences) {
          await stream.writeSSE({
            event: 'sentence',
            data: JSON.stringify({ text: sentence }),
          });
        }
        await stream.writeSSE({
          event: 'complete',
          data: JSON.stringify(response),
        });
      });
    }

    return c.json(response, 200);
  });

  return router;
}
