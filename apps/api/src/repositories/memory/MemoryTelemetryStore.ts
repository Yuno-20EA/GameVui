import type { LlmUsageLogRow } from '../../db/schema/telemetry.js';
import type { ITelemetryRepository, LogLlmUsageInput } from '../contracts.js';

export class MemoryTelemetryStore implements ITelemetryRepository {
  private readonly logs: LlmUsageLogRow[] = [];

  public record(entry: LogLlmUsageInput): Promise<void> {
    this.logs.push({
      ...entry,
      createdAt: new Date(),
    });
    return Promise.resolve();
  }

  public getDailyCostUsd(since: Date): Promise<number> {
    let total = 0;
    for (const log of this.logs) {
      if (log.createdAt >= since) {
        const val = Number(log.costUsd);
        if (Number.isFinite(val)) {
          total += val;
        }
      }
    }
    return Promise.resolve(total);
  }

  public getAll(): readonly LlmUsageLogRow[] {
    return this.logs;
  }
}
