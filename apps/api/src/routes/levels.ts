import {
  CreateLevelRequestSchema,
  SkillSchema,
  type PublicSamplesResponse,
} from '@ielts-quest/shared';
import { Hono } from 'hono';
import { BadRequestError } from '../errors/index.js';
import type { RequestIdentityVariables } from '../middleware/rateLimit.js';
import type { ILevelSpecRepository } from '../repositories/index.js';
import type { LevelGeneratorService } from '../services/LevelGeneratorService.js';

export function createLevelsRoute(deps: {
  readonly levelRepo: ILevelSpecRepository;
  readonly generator: LevelGeneratorService;
}): Hono<{ Variables: RequestIdentityVariables }> {
  const router = new Hono<{ Variables: RequestIdentityVariables }>();

  router.get('/samples', async (c) => {
    const skillQuery = c.req.query('skill');
    let skillFilter: 'reading' | 'listening' | 'writing' | 'speaking' | undefined;
    if (skillQuery !== undefined) {
      const parsedSkill = SkillSchema.safeParse(skillQuery);
      if (!parsedSkill.success) {
        throw new BadRequestError(`Unsupported skill query: ${skillQuery}`);
      }
      skillFilter = parsedSkill.data;
    }

    const rows = await deps.levelRepo.listPublicSamples(skillFilter);
    const payload: PublicSamplesResponse = {
      samples: rows.map((row) => ({
        id: row.id,
        skill: row.skill,
        targetBand: Number(row.targetBand),
        spec: row.specJson,
      })),
    };
    return c.json(payload, 200);
  });

  router.post('/:skill', async (c) => {
    const rawSkill = c.req.param('skill');
    if (rawSkill !== 'reading' && rawSkill !== 'listening') {
      throw new BadRequestError(
        `Level generation only supports reading or listening, received: ${rawSkill}`
      );
    }

    let rawBody: unknown;
    try {
      rawBody = (await c.req.json()) as unknown;
    } catch {
      throw new BadRequestError('Request body must be valid JSON.');
    }

    const parsedBody = CreateLevelRequestSchema.safeParse(rawBody);
    if (!parsedBody.success) {
      throw new BadRequestError(
        'Invalid level generation payload.',
        parsedBody.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`)
      );
    }

    const result = await deps.generator.generateOrGet({
      skill: rawSkill,
      rawText: parsedBody.data.rawText,
      targetBand: parsedBody.data.targetBand,
      ...(parsedBody.data.title !== undefined ? { title: parsedBody.data.title } : {}),
      requestId: c.get('requestId'),
      ipHash: c.get('ipHash'),
      endpoint: `/api/levels/${rawSkill}`,
    });

    return c.json(result, 200);
  });

  return router;
}
