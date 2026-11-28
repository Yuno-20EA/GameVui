import { and, eq, sql } from 'drizzle-orm';
import { LevelSpecSchema, SkillSchema, type Skill } from '@ielts-quest/shared';
import type { Database } from '../../db/client.js';
import { levelSpecs, type LevelSpecRow } from '../../db/schema/levelSpecs.js';
import {
  AppDatabaseError,
  ConflictError,
  isPgUniqueViolation,
} from '../../errors/index.js';
import type {
  ILevelSpecRepository,
  SaveLevelSpecInput,
  StoredLevelSpec,
} from '../contracts.js';

function mapRowToStored(row: LevelSpecRow): StoredLevelSpec {
  const skillParsed = SkillSchema.safeParse(row.skill);
  const specParsed = LevelSpecSchema.safeParse(row.specJson);
  if (!skillParsed.success || !specParsed.success) {
    throw new AppDatabaseError(
      'VALIDATION_ERROR',
      `Corrupted level_specs record in database for id=${row.id}`
    );
  }

  return {
    id: row.id,
    sourceHash: row.sourceHash,
    schemaVersion: row.schemaVersion,
    skill: skillParsed.data,
    targetBand: row.targetBand,
    specJson: specParsed.data,
    isPublicSample: row.isPublicSample,
    hitCount: row.hitCount,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export class PostgresLevelSpecRepository implements ILevelSpecRepository {
  private readonly db: Database;

  public constructor(db: Database) {
    this.db = db;
  }

  public async findBySourceHash(
    sourceHash: string,
    schemaVersion: number
  ): Promise<StoredLevelSpec | null> {
    try {
      const rows = await this.db
        .select()
        .from(levelSpecs)
        .where(
          and(
            eq(levelSpecs.sourceHash, sourceHash),
            eq(levelSpecs.schemaVersion, schemaVersion)
          )
        )
        .limit(1);

      const first = rows[0];
      return first ? mapRowToStored(first) : null;
    } catch (err: unknown) {
      if (err instanceof AppDatabaseError) throw err;
      throw new AppDatabaseError('DB_CONNECTION_ERROR', 'Failed to query level_specs', err);
    }
  }

  public async save(entry: SaveLevelSpecInput): Promise<StoredLevelSpec> {
    try {
      const rows = await this.db
        .insert(levelSpecs)
        .values({
          id: entry.id,
          sourceHash: entry.sourceHash,
          schemaVersion: entry.schemaVersion,
          skill: entry.skill,
          targetBand: entry.targetBand,
          specJson: entry.specJson,
          isPublicSample: entry.isPublicSample,
        })
        .returning();

      const inserted = rows[0];
      if (!inserted) {
        throw new AppDatabaseError('DB_CONNECTION_ERROR', 'Insert returned no row');
      }
      return mapRowToStored(inserted);
    } catch (err: unknown) {
      if (isPgUniqueViolation(err)) {
        throw new ConflictError(
          `LevelSpec already exists for sourceHash=${entry.sourceHash} schemaVersion=${String(entry.schemaVersion)}`,
          err
        );
      }
      if (err instanceof AppDatabaseError) throw err;
      throw new AppDatabaseError('DB_CONNECTION_ERROR', 'Failed to save level_spec', err);
    }
  }

  public async upsert(entry: SaveLevelSpecInput): Promise<StoredLevelSpec> {
    try {
      const rows = await this.db
        .insert(levelSpecs)
        .values({
          id: entry.id,
          sourceHash: entry.sourceHash,
          schemaVersion: entry.schemaVersion,
          skill: entry.skill,
          targetBand: entry.targetBand,
          specJson: entry.specJson,
          isPublicSample: entry.isPublicSample,
        })
        .onConflictDoUpdate({
          target: [levelSpecs.sourceHash, levelSpecs.schemaVersion],
          set: {
            specJson: entry.specJson,
            targetBand: entry.targetBand,
            skill: entry.skill,
            isPublicSample: entry.isPublicSample,
            updatedAt: new Date(),
          },
        })
        .returning();

      const upserted = rows[0];
      if (!upserted) {
        throw new AppDatabaseError('DB_CONNECTION_ERROR', 'Upsert returned no row');
      }
      return mapRowToStored(upserted);
    } catch (err: unknown) {
      if (err instanceof AppDatabaseError) throw err;
      throw new AppDatabaseError('DB_CONNECTION_ERROR', 'Failed to upsert level_spec', err);
    }
  }

  public async incrementHitCount(id: string): Promise<void> {
    try {
      await this.db
        .update(levelSpecs)
        .set({
          hitCount: sql`${levelSpecs.hitCount} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(levelSpecs.id, id));
    } catch (err: unknown) {
      throw new AppDatabaseError('DB_CONNECTION_ERROR', 'Failed to increment hit_count', err);
    }
  }

  public async listPublicSamples(skill?: Skill): Promise<readonly StoredLevelSpec[]> {
    try {
      const condition = skill
        ? and(eq(levelSpecs.isPublicSample, true), eq(levelSpecs.skill, skill))
        : eq(levelSpecs.isPublicSample, true);

      const rows = await this.db.select().from(levelSpecs).where(condition);
      return rows.map(mapRowToStored);
    } catch (err: unknown) {
      if (err instanceof AppDatabaseError) throw err;
      throw new AppDatabaseError('DB_CONNECTION_ERROR', 'Failed to list public samples', err);
    }
  }
}
