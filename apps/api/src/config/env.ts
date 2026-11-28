import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const currentDir = dirname(fileURLToPath(import.meta.url));
const DEFAULT_REPO_ROOT = resolve(currentDir, '../../../..');

/**
 * Loads the monorepo root `.env` file when present (Node >= 22) without overriding
 * explicitly supplied process environment variables.
 */
export function loadRootEnvIfPresent(repoRoot: string = DEFAULT_REPO_ROOT): boolean {
  const envPath = resolve(repoRoot, '.env');
  if (!existsSync(envPath)) {
    return false;
  }
  loadEnvFile(envPath);
  return true;
}

const EnvSchema = z.object({
  PORT: z.coerce.number().int().positive().max(65535).default(3001),
  LLM_MODE: z.enum(['fixture', 'live']).default('fixture'),
  LLM_PROVIDER: z.enum(['gemini', 'anthropic']).default('gemini'),
  GEMINI_API_KEY: z.string().trim().optional(),
  GEMINI_MODEL: z.string().trim().default('gemini-2.5-flash'),
  ANTHROPIC_API_KEY: z.string().trim().optional(),
  ANTHROPIC_MODEL: z.string().trim().default('claude-sonnet-4-20250514'),
  DATABASE_URL: z.string().trim().optional(),
  REDIS_URL: z.string().trim().optional(),
  DAILY_BUDGET_USD: z.coerce.number().nonnegative().default(5.0),
  RATE_LIMIT_MAX_PER_MIN: z.coerce.number().int().positive().default(20),
  IP_HASH_SALT: z.string().min(4).default('ielts-quest-dev-salt'),
  CORS_ORIGIN: z.string().trim().default('http://localhost:5173'),
});

export type AppEnv = z.infer<typeof EnvSchema>;

export function loadEnv(raw: Record<string, string | undefined> = process.env): AppEnv {
  const parsed = EnvSchema.safeParse(raw);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid API environment configuration: ${details}`);
  }
  return parsed.data;
}
