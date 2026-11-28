import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRootEnvIfPresent } from '../config/env.js';
import { PostgresLevelSpecRepository } from '../repositories/index.js';
import { createDbConnection } from './client.js';
import { seedFromDirectories } from './seedRunner.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(currentDir, '../../../../');

async function main(): Promise<void> {
  loadRootEnvIfPresent(repoRoot);
  const databaseUrl =
    process.env['DATABASE_URL'] ??
    'postgresql://postgres:postgres@localhost:5432/ielts_quest';

  const connection = createDbConnection(databaseUrl);
  try {
    const repo = new PostgresLevelSpecRepository(connection.db);
    const summary = await seedFromDirectories(repo, [
      resolve(repoRoot, 'fixtures/passages'),
      resolve(repoRoot, 'corpus/reading'),
      resolve(repoRoot, 'corpus/listening'),
      resolve(repoRoot, 'corpus/writing'),
      resolve(repoRoot, 'corpus/speaking'),
    ]);

    console.log(
      `Seed complete: scanned=${String(summary.scannedFiles)}, seeded=${String(summary.seededCount)}, skipped=${String(summary.skippedFiles.length)}`
    );
  } finally {
    await connection.close();
  }
}

main().catch((err: unknown) => {
  console.error('Database seed failed:', err);
  process.exitCode = 1;
});
