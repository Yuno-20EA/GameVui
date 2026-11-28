import type { ApiErrorResponse } from '@ielts-quest/shared';
import type { ErrorHandler } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { AppDatabaseError, AppHttpError, ConflictError } from '../errors/index.js';

export const globalErrorHandler: ErrorHandler = (err, c) => {
  if (err instanceof AppHttpError) {
    const body: ApiErrorResponse = {
      code: err.code,
      message: err.message,
      ...(err.details ? { details: [...err.details] } : {}),
    };
    return c.json(body, err.statusCode as ContentfulStatusCode);
  }

  if (err instanceof ConflictError) {
    const body: ApiErrorResponse = {
      code: err.code,
      message: err.message,
    };
    return c.json(body, 409);
  }

  if (err instanceof AppDatabaseError) {
    const body: ApiErrorResponse = {
      code: err.code,
      message: err.message,
    };
    return c.json(body, 503);
  }

  const fallback: ApiErrorResponse = {
    code: 'INTERNAL_ERROR',
    message: err instanceof Error ? err.message : 'Unexpected server error.',
  };
  return c.json(fallback, 500);
};
