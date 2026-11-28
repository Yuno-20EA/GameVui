import { readdir, readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { validateSpec } from '@ielts-quest/shared';
import { generateUuidV7 } from './client.js';
import type { ILevelSpecRepository } from '../repositories/index.js';

export interface SeedSummary {
  readonly scannedFiles: number;
  readonly seededCount: number;
  readonly skippedFiles: readonly string[];
}

async function collectJsonFiles(dirPath: string): Promise<string[]> {
  try {
    const entries = await readdir(dirPath, { withFileTypes: true });
    const files: string[] = [];

    for (const entry of entries) {
      const fullPath = join(dirPath, entry.name);
      if (entry.isDirectory()) {
        const nested = await collectJsonFiles(fullPath);
        files.push(...nested);
      } else if (entry.isFile() && extname(entry.name) === '.json') {
        files.push(fullPath);
      }
    }
    return files;
  } catch (err: unknown) {
    const nodeErr = err as NodeJS.ErrnoException;
    if (nodeErr.code === 'ENOENT') {
      return [];
    }
    throw err;
  }
}

/**
 * Validates and seeds sample LevelSpec JSON files from fixture/corpus directories
 * into `level_specs` with `isPublicSample = true` to prevent cold-start latency.
 */
export async function seedFromDirectories(
  repo: ILevelSpecRepository,
  directories: readonly string[]
): Promise<SeedSummary> {
  const allFiles: string[] = [];
  for (const dir of directories) {
    const files = await collectJsonFiles(dir);
    allFiles.push(...files);
  }

  let seededCount = 0;
  const skippedFiles: string[] = [];

  for (const filePath of allFiles) {
    const content = await readFile(filePath, 'utf8');
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(content) as unknown;
    } catch {
      skippedFiles.push(filePath);
      continue;
    }

    const rawCandidate =
      typeof parsedJson === 'object' && parsedJson !== null && 'spec' in parsedJson
        ? (parsedJson as { readonly spec: unknown }).spec
        : parsedJson;

    const validation = validateSpec(rawCandidate);
    if (!validation.ok) {
      skippedFiles.push(filePath);
      continue;
    }

    const spec = validation.spec;
    await repo.upsert({
      id: generateUuidV7(),
      sourceHash: spec.sourceHash,
      schemaVersion: spec.schemaVersion,
      skill: spec.skill,
      targetBand: spec.targetBand.toFixed(1),
      specJson: spec,
      isPublicSample: true,
    });
    seededCount += 1;
  }

  return {
    scannedFiles: allFiles.length,
    seededCount,
    skippedFiles,
  };
}
