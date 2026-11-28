import type { Skill } from '@ielts-quest/shared';
import { ConflictError } from '../../errors/index.js';
import type {
  ILevelSpecRepository,
  SaveLevelSpecInput,
  StoredLevelSpec,
} from '../contracts.js';

function makeCompositeKey(sourceHash: string, schemaVersion: number): string {
  return `${sourceHash}:${String(schemaVersion)}`;
}

export class MemoryLevelSpecStore implements ILevelSpecRepository {
  private readonly byKey = new Map<string, StoredLevelSpec>();
  private readonly keyById = new Map<string, string>();

  public findBySourceHash(
    sourceHash: string,
    schemaVersion: number
  ): Promise<StoredLevelSpec | null> {
    const key = makeCompositeKey(sourceHash, schemaVersion);
    return Promise.resolve(this.byKey.get(key) ?? null);
  }

  public save(entry: SaveLevelSpecInput): Promise<StoredLevelSpec> {
    const key = makeCompositeKey(entry.sourceHash, entry.schemaVersion);
    if (this.byKey.has(key)) {
      return Promise.reject(
        new ConflictError(
          `LevelSpec already exists for sourceHash=${entry.sourceHash} schemaVersion=${String(entry.schemaVersion)}`
        )
      );
    }

    const now = new Date();
    const record: StoredLevelSpec = {
      ...entry,
      hitCount: 1,
      createdAt: now,
      updatedAt: now,
    };
    this.byKey.set(key, record);
    this.keyById.set(record.id, key);
    return Promise.resolve(record);
  }

  public upsert(entry: SaveLevelSpecInput): Promise<StoredLevelSpec> {
    const key = makeCompositeKey(entry.sourceHash, entry.schemaVersion);
    const existing = this.byKey.get(key);
    const now = new Date();

    const record: StoredLevelSpec = existing
      ? {
          ...existing,
          skill: entry.skill,
          targetBand: entry.targetBand,
          specJson: entry.specJson,
          isPublicSample: entry.isPublicSample,
          updatedAt: now,
        }
      : {
          ...entry,
          hitCount: 1,
          createdAt: now,
          updatedAt: now,
        };

    this.byKey.set(key, record);
    this.keyById.set(record.id, key);
    return Promise.resolve(record);
  }

  public incrementHitCount(id: string): Promise<void> {
    const key = this.keyById.get(id);
    if (!key) return Promise.resolve();

    const existing = this.byKey.get(key);
    if (!existing) return Promise.resolve();

    this.byKey.set(key, {
      ...existing,
      hitCount: existing.hitCount + 1,
      updatedAt: new Date(),
    });
    return Promise.resolve();
  }

  public listPublicSamples(skill?: Skill): Promise<readonly StoredLevelSpec[]> {
    const items = [...this.byKey.values()].filter((item) => {
      if (!item.isPublicSample) return false;
      return skill ? item.skill === skill : true;
    });
    return Promise.resolve(items);
  }

  public size(): number {
    return this.byKey.size;
  }
}
