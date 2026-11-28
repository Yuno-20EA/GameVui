import { gte, sql } from 'drizzle-orm';
import type { Database } from '../../db/client.js';
import { llmUsageLogs } from '../../db/schema/telemetry.js';
import { AppDatabaseError } from '../../errors/index.js';
import type { ITelemetryRepository, LogLlmUsageInput } from '../contracts.js';

export class PostgresTelemetryRepository implements ITelemetryRepository {
  private readonly db: Database;

  public constructor(db: Database) {
    this.db = db;
  }

  public async record(entry: LogLlmUsageInput): Promise<void> {
    try {
      await this.db.insert(llmUsageLogs).values({
        id: entry.id,
        requestId: entry.requestId,
        endpoint: entry.endpoint,
        model: entry.model,
        inputTokens: entry.inputTokens,
        outputTokens: entry.outputTokens,
        costUsd: entry.costUsd,
        latencyMs: entry.latencyMs,
        cacheHit: entry.cacheHit,
        ipHash: entry.ipHash,
      });
    } catch (err: unknown) {
      throw new AppDatabaseError('DB_CONNECTION_ERROR', 'Failed to record LLM usage log', err);
    }
  }

  public async getDailyCostUsd(since: Date): Promise<number> {
    try {
      const rows = await this.db
        .select({
          total: sql<string>`COALESCE(SUM(${llmUsageLogs.costUsd}), 0)`,
        })
        .from(llmUsageLogs)
        .where(gte(llmUsageLogs.createdAt, since));

      const raw = rows[0]?.total ?? '0';
      const parsed = Number(raw);
      return Number.isFinite(parsed) ? parsed : 0;
    } catch (err: unknown) {
      throw new AppDatabaseError('DB_CONNECTION_ERROR', 'Failed to compute daily cost', err);
    }
  }
}
