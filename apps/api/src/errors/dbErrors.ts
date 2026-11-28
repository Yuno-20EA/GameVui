export type AppErrorCode =
  | 'DB_CONFLICT'
  | 'DB_CONNECTION_ERROR'
  | 'CACHE_ERROR'
  | 'VALIDATION_ERROR';

/**
 * Typed application error mapped from database/cache infrastructure failures.
 */
export class AppDatabaseError extends Error {
  public readonly code: AppErrorCode;
  public readonly causeError?: unknown;

  public constructor(code: AppErrorCode, message: string, causeError?: unknown) {
    super(message);
    this.name = 'AppDatabaseError';
    this.code = code;
    this.causeError = causeError;
  }
}

export class ConflictError extends AppDatabaseError {
  public constructor(message: string, causeError?: unknown) {
    super('DB_CONFLICT', message, causeError);
    this.name = 'ConflictError';
  }
}

/**
 * Inspects unknown driver errors for PostgreSQL unique_violation (23505).
 */
export function isPgUniqueViolation(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) {
    return false;
  }
  const record = err as Record<string, unknown>;
  if (record['code'] === '23505') {
    return true;
  }
  if (typeof record['cause'] === 'object' && record['cause'] !== null) {
    const cause = record['cause'] as Record<string, unknown>;
    return cause['code'] === '23505';
  }
  return false;
}
