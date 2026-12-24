import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { serverCache } from '@/services/cache';

describe('serverCache', () => {
  beforeEach(() => {
    serverCache.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('stores and retrieves cached entries before TTL expires', () => {
    serverCache.set('test_key', { value: 42 }, 60);
    expect(serverCache.has('test_key')).toBe(true);
    expect(serverCache.get<{ value: number }>('test_key')).toEqual({ value: 42 });
  });

  it('expires entries after TTL elapses', () => {
    serverCache.set('short_lived', 'hello', 5);
    vi.advanceTimersByTime(5100);
    expect(serverCache.get('short_lived')).toBeNull();
    expect(serverCache.has('short_lived')).toBe(false);
  });

  it('supports manual deletion and clearing', () => {
    serverCache.set('a', 1, 60);
    serverCache.set('b', 2, 60);
    serverCache.delete('a');
    expect(serverCache.get('a')).toBeNull();
    expect(serverCache.get('b')).toBe(2);
    serverCache.clear();
    expect(serverCache.get('b')).toBeNull();
  });
});
