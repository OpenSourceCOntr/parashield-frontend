import { devError } from './devConsole';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    /**
     * Parsed `Retry-After` in milliseconds, when the server sent one. Retry
     * logic honours this instead of its own backoff for 429/408 (issue #231).
     */
    public readonly retryAfterMs?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export class WalletError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = 'WalletError';
  }
}

// `message` must always be a short, user-safe string. Raw diagnostics (result
// XDR, simulation error dumps, JSON error bodies) belong in `details` — they
// are useful for logging/debugging but must never be shown to the user
// directly (issue #199).
export class ContractError extends Error {
  constructor(
    message: string,
    public readonly txHash?: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ContractError';
  }
}

/**
 * Soroban has archived one or more persistent entries this call touches (a
 * product config, a pool's state). Simulation still "succeeds" but comes back
 * with a restorePreamble; submitting anyway fails on-chain with an opaque
 * "entry archived" error (issue #230).
 *
 * `restoreXdr` is an unsigned RestoreFootprint transaction that brings those
 * entries back — sign and submit it, then retry the original call.
 */
export class StateArchivedError extends ContractError {
  constructor(
    message: string,
    public readonly restoreXdr: string,
    public readonly minResourceFee: string,
  ) {
    super(message);
    this.name = 'StateArchivedError';
  }
}

export class OracleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OracleError';
  }
}

export function isApiError(err: unknown): err is ApiError {
  return err instanceof ApiError;
}

// Maps known backend error codes to friendly, user-safe strings.
const FRIENDLY_API_MESSAGES: Record<string, string> = {
  validation_error: 'Some of the information you provided is invalid. Please check your inputs and try again.',
  invalid_input: 'Some of the information you provided is invalid. Please check your inputs and try again.',
  not_found: 'The requested resource could not be found.',
  unauthorized: 'You are not authorised to perform this action.',
  forbidden: 'You do not have permission to perform this action.',
  conflict: 'This action conflicts with existing data. Please refresh and try again.',
  rate_limited: 'Too many requests. Please wait a moment and try again.',
  insufficient_funds: 'Insufficient funds to complete this transaction.',
  policy_not_active: 'This policy is not currently active.',
  coverage_expired: 'Your coverage has expired. Please renew to continue.',
};

export function toUserMessage(err: unknown): string {
  if (err instanceof ApiError) {
    // 5xx bodies can carry internal error text (stack traces, DB errors)
    // that isn't meant for end users — show a generic message instead.
    if (err.status >= 500) return 'Something went wrong on our end. Please try again shortly.';

    // 4xx: map known codes to friendly text; never surface raw API messages.
    if (err.code && FRIENDLY_API_MESSAGES[err.code]) {
      return FRIENDLY_API_MESSAGES[err.code];
    }
    devError('ApiError 4xx raw message (not shown to user):', err.message, { status: err.status, code: err.code });
    return 'Request failed. Please try again.';
  }
  if (err instanceof WalletError) return err.message;
  // Checked before ContractError (its base): the message already explains the
  // situation in user terms and needs no "Contract call failed" prefix.
  if (err instanceof StateArchivedError) return err.message;
  if (err instanceof ContractError) {
    if (err.details !== undefined) devError('ContractError details:', err.details);
    return `Contract call failed: ${err.message}`;
  }
  if (err instanceof Error) return err.message;
  return 'An unexpected error occurred. Please try again.';
}
