import { describe, it, expect } from 'vitest';
import { formatUSDC } from '../lib/format';
import type { Policy } from '../types';

/**
 * Mirrors the search predicate from policies/page.tsx so the coverage-match
 * logic can be tested without mounting the full page.
 */
function matchesQuery(p: Policy, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    p.id.toLowerCase().includes(q) ||
    p.status.toLowerCase().includes(q) ||
    formatUSDC(p.coverage).toLowerCase().includes(q) ||
    (p.product?.name?.toLowerCase().includes(q) ?? false)
  );
}

function makePolicy(overrides: Partial<Policy> = {}): Policy {
  return {
    id: 'policy-abc123',
    productId: 'prod-1',
    policyholder: 'GWALLET',
    coverage: '1000000000', // 100.00 USDC in stroops
    premiumPaid: '5000000',
    oracleKey: 'rainfall:0,0:2026-01',
    startTime: 1_700_000_000,
    endTime:   1_800_000_000,
    status: 'Active',
    product: {
      id: 'prod-1',
      name: 'Rainfall Cover',
      category: 'crop',
      triggerType: 'Threshold',
      threshold: '50',
      comparison: 'LessThan',
      coverageMin: '100000000',
      coverageMax: '10000000000',
      premiumRate: 500,
      maxDuration: 90,
      status: 'Active',
    },
    ...overrides,
  };
}

describe('policy coverage search (#1037)', () => {
  it('matches by USDC formatted value, not raw stroops', () => {
    // 1_000_000_000 stroops = 100.00 USDC
    const p = makePolicy({ coverage: '1000000000' });
    expect(matchesQuery(p, '100')).toBe(true);   // matches display value
    expect(matchesQuery(p, '100.00')).toBe(true); // exact display value
  });

  it('does not match unrelated amounts via raw stroop substring', () => {
    // 2_500_000_000 stroops = 250.00 USDC; raw contains "100" but display does not
    const p = makePolicy({ coverage: '2100000000' }); // 210.00 USDC
    // "100" is a substring of raw "2100000000" but NOT of display "210.00 USDC"
    expect(matchesQuery(p, '100')).toBe(false);
    expect(matchesQuery(p, '210')).toBe(true);
  });

  it('matches by policy id', () => {
    const p = makePolicy({ id: 'policy-xyz999' });
    expect(matchesQuery(p, 'xyz999')).toBe(true);
    expect(matchesQuery(p, 'abc')).toBe(false);
  });

  it('matches by status (case-insensitive)', () => {
    const p = makePolicy({ status: 'Active' });
    expect(matchesQuery(p, 'active')).toBe(true);
    expect(matchesQuery(p, 'ACTIVE')).toBe(true);
    expect(matchesQuery(p, 'expired')).toBe(false);
  });

  it('matches by product name', () => {
    const p = makePolicy();
    expect(matchesQuery(p, 'rainfall')).toBe(true);
    expect(matchesQuery(p, 'flood')).toBe(false);
  });

  it('returns true for empty query', () => {
    expect(matchesQuery(makePolicy(), '')).toBe(true);
    expect(matchesQuery(makePolicy(), '   ')).toBe(true);
  });
});
