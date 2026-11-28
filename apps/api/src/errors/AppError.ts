export type HttpErrorCode =
  | 'BAD_REQUEST'
  | 'VALIDATION_FAILED'
  | 'RATE_LIMITED'
  | 'BUDGET_EXCEEDED'
  | 'LLM_PROVIDER_ERROR'
  | 'INTERNAL_ERROR';

export class AppHttpError extends Error {
  public readonly statusCode: number;
  public readonly code: HttpErrorCode;
  public readonly details?: readonly string[];

  public constructor(
    statusCode: number,
    code: HttpErrorCode,
    message: string,
    details?: readonly string[]
  ) {
    super(message);
    this.name = 'AppHttpError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class ValidationHttpError extends AppHttpError {
  public constructor(message: string, details?: readonly string[]) {
    super(422, 'VALIDATION_FAILED', message, details);
    this.name = 'ValidationHttpError';
  }
}

export class BadRequestError extends AppHttpError {
  public constructor(message: string, details?: readonly string[]) {
    super(400, 'BAD_REQUEST', message, details);
    this.name = 'BadRequestError';
  }
}

export class RateLimitError extends AppHttpError {
  public constructor(message = 'Rate limit exceeded. Please retry after a minute.') {
    super(429, 'RATE_LIMITED', message);
    this.name = 'RateLimitError';
  }
}

export class BudgetExceededError extends AppHttpError {
  public constructor(message = 'Daily LLM budget cap reached. Try fixture mode or wait until tomorrow.') {
    super(429, 'BUDGET_EXCEEDED', message);
    this.name = 'BudgetExceededError';
  }
}

export class LlmProviderError extends AppHttpError {
  public constructor(message: string) {
    super(502, 'LLM_PROVIDER_ERROR', message);
    this.name = 'LlmProviderError';
  }
}
