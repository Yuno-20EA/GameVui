import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: [
    './src/db/schema/sessions.ts',
    './src/db/schema/levelSpecs.ts',
    './src/db/schema/telemetry.ts',
  ],
  out: './drizzle/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url:
      process.env['DATABASE_URL'] ??
      'postgresql://postgres:postgres@localhost:5432/ielts_quest',
  },
  verbose: true,
  strict: true,
});
