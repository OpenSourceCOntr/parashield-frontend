import { describe, expect, it, vi } from 'vitest';
import { ApiError, WalletError, ContractError, isApiError, toUserMessage } from '../lib/errors';

describe('ApiError', () => {
  it('is an instance of Error', () => {
    const err = new ApiError('Not found', 404);
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe('ApiError');
    expect(err.status).toBe(404);
    expect(err.message).toBe('Not found');
  });
});

describe('WalletError', () => {
  it('preserves cause', () => {
    const cause = new Error('underlying');
    const err   = new WalletError('Connection failed', cause);
    expect(err.cause).toBe(cause);
    expect(err.name).toBe('WalletError');
  });
});

describe('ContractError', () => {
  it('stores tx hash', () => {
    const err = new ContractError('Tx failed', 'abc123');
    expect(err.txHash).toBe('abc123');
  });
});

describe('isApiError', () => {
  it('returns true for ApiError instances', () => {
    expect(isApiError(new ApiError('x', 500))).toBe(true);
  });
  it('returns false for other errors', () => {
    expect(isApiError(new Error('x'))).toBe(false);
    expect(isApiError('string')).toBe(false);
    expect(isApiError(null)).toBe(false);
  });
});

describe('toUserMessage', () => {
  it('returns friendly message for known 4xx code', () => {
    expect(toUserMessage(new ApiError('Validation dump', 422, 'validation_error')))
      .toBe('Some of the information you provided is invalid. Please check your inputs and try again.');
    expect(toUserMessage(new ApiError('raw body', 404, 'not_found')))
      .toBe('The requested resource could not be found.');
  });

  it('returns generic message for unknown 4xx (does not leak raw text)', () => {
    const msg = toUserMessage(new ApiError('internal field: db_id=42', 400));
    expect(msg).toBe('Request failed. Please try again.');
    expect(msg).not.toContain('db_id');
  });

  it('returns generic message for 5xx', () => {
    expect(toUserMessage(new ApiError('DB connection failed', 500)))
      .toBe('Something went wrong on our end. Please try again shortly.');
  });

  it('extracts message from WalletError', () => {
    expect(toUserMessage(new WalletError('No wallet'))).toBe('No wallet');
  });

  it('prefixes contract errors', () => {
    const msg = toUserMessage(new ContractError('out of gas'));
    expect(msg).toContain('Contract call failed');
    expect(msg).toContain('out of gas');
  });

  it('returns generic message for unknown errors', () => {
    expect(toUserMessage(null)).toBe('An unexpected error occurred. Please try again.');
    expect(toUserMessage('oops')).toBe('An unexpected error occurred. Please try again.');
  });

  it('extracts message from generic Error', () => {
    expect(toUserMessage(new Error('boom'))).toBe('boom');
  });
});
