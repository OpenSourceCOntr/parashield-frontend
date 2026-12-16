import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  subscribe,
  unsubscribe,
  reportRequestFailure,
  reportRequestSuccess,
  isRequestsFailing,
  resetNetworkStatus,
} from '@/lib/networkStatus';

beforeEach(() => {
  vi.useFakeTimers();
  Object.defineProperty(navigator, 'onLine', { value: true, writable: true, configurable: true });
  resetNetworkStatus();
});

afterEach(() => {
  resetNetworkStatus();
  vi.useRealTimers();
});

describe('subscribe / unsubscribe', () => {
  it('calls listener when network transitions to failing', () => {
    const listener = vi.fn();
    subscribe(listener);
    reportRequestFailure();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('calls listener when network recovers', () => {
    const listener = vi.fn();
    subscribe(listener);
    reportRequestFailure();
    reportRequestSuccess();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('removes listener via returned unsubscribe fn', () => {
    const listener = vi.fn();
    const off = subscribe(listener);
    off();
    reportRequestFailure();
    expect(listener).not.toHaveBeenCalled();
  });

  it('removes listener via explicit unsubscribe', () => {
    const listener = vi.fn();
    subscribe(listener);
    unsubscribe(listener);
    reportRequestFailure();
    expect(listener).not.toHaveBeenCalled();
  });
});

describe('probe lifecycle', () => {
  it('starts probe when requestsFailing is set and listeners exist', () => {
    const setIntervalSpy = vi.spyOn(globalThis, 'setInterval');
    subscribe(vi.fn());
    reportRequestFailure();
    expect(setIntervalSpy).toHaveBeenCalled();
  });

  it('stops probe when requestsFailing becomes false', async () => {
    const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval');
    subscribe(vi.fn());
    reportRequestFailure();
    reportRequestSuccess();
    expect(clearIntervalSpy).toHaveBeenCalled();
  });

  it('stops probe when listener count reaches 0', () => {
    const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval');
    const listener = vi.fn();
    subscribe(listener);
    reportRequestFailure();
    unsubscribe(listener);
    expect(clearIntervalSpy).toHaveBeenCalled();
  });

  it('probe fires fetch when navigator.onLine is true', async () => {
    const fetchMock = vi.fn().mockResolvedValue({});
    vi.stubGlobal('fetch', fetchMock);
    subscribe(vi.fn());
    reportRequestFailure();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(fetchMock).toHaveBeenCalledWith('/favicon.ico', { method: 'HEAD', cache: 'no-store' });
    vi.unstubAllGlobals();
  });

  it('probe skips fetch when navigator.onLine is false', async () => {
    Object.defineProperty(navigator, 'onLine', { value: false, writable: true, configurable: true });
    const fetchMock = vi.fn().mockResolvedValue({});
    vi.stubGlobal('fetch', fetchMock);
    subscribe(vi.fn());
    reportRequestFailure();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(fetchMock).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('successful probe fetch marks requests as succeeding', async () => {
    const fetchMock = vi.fn().mockResolvedValue({});
    vi.stubGlobal('fetch', fetchMock);
    subscribe(vi.fn());
    reportRequestFailure();
    expect(isRequestsFailing()).toBe(true);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(isRequestsFailing()).toBe(false);
    vi.unstubAllGlobals();
  });
});

describe('resetNetworkStatus', () => {
  it('clears requestsFailing flag', () => {
    reportRequestFailure();
    resetNetworkStatus();
    expect(isRequestsFailing()).toBe(false);
  });

  it('clears all listeners so none are called after reset', () => {
    const listener = vi.fn();
    subscribe(listener);
    resetNetworkStatus();
    reportRequestFailure();
    expect(listener).not.toHaveBeenCalled();
  });

  it('stops any running probe interval', () => {
    const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval');
    subscribe(vi.fn());
    reportRequestFailure();
    resetNetworkStatus();
    expect(clearIntervalSpy).toHaveBeenCalled();
  });
});
