import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';

// ── Hoisted mocks ─────────────────────────────────────────────────────────────

const { fetchUserClaims } = vi.hoisted(() => ({ fetchUserClaims: vi.fn() }));

vi.mock('@/lib/api', () => ({ fetchUserClaims }));

vi.mock('@/hooks/useWallet', () => ({
  useWallet: vi.fn(() => ({ address: 'GWALLET123', connected: true })),
}));

vi.mock('@/hooks/usePolicies', () => ({
  usePolicies: vi.fn(() => ({ policies: [], loading: false, error: null, refetch: vi.fn() })),
}));

vi.mock('@/context/ToastContext', () => ({
  useToast: vi.fn(() => ({ show: vi.fn() })),
}));

vi.mock('@/components/ConnectWalletPrompt', () => ({
  ConnectWalletPrompt: () => <div>connect prompt</div>,
}));

vi.mock('@/components/WalletAddressDisplay', () => ({
  WalletAddressDisplay: () => <span>wallet</span>,
}));

vi.mock('@/components/StatsCard', () => ({
  StatsCard: ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div>{label}: {value}</div>
  ),
}));

vi.mock('@/components/PolicyCard', () => ({
  PolicyCard: () => <div>policy card</div>,
}));

vi.mock('@/components/Skeleton', () => ({
  Skeleton: () => <div>skeleton</div>,
  SkeletonCard: () => <div>skeleton card</div>,
}));

vi.mock('@/components/EmptyState', () => ({
  EmptyState: ({ title }: { title: string }) => <div>{title}</div>,
}));

vi.mock('@/components/Badge', () => ({
  Badge: ({ label }: { label: string }) => <span>{label}</span>,
}));

import React from 'react';
import DashboardPage from '../app/dashboard/page';

describe('DashboardPage — Recent Claims error handling (#1036)', () => {
  beforeEach(() => {
    fetchUserClaims.mockReset();
  });

  it('shows an error message when loadRecentClaims fails', async () => {
    fetchUserClaims.mockRejectedValue(new Error('Network error'));

    await act(async () => {
      render(<DashboardPage />);
    });

    await waitFor(() => {
      expect(screen.getByText('Network error')).toBeTruthy();
    });
  });

  it('shows a Retry button on failure', async () => {
    fetchUserClaims.mockRejectedValue(new Error('Network error'));

    await act(async () => {
      render(<DashboardPage />);
    });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /retry/i })).toBeTruthy();
    });
  });

  it('retries and clears the error on success', async () => {
    fetchUserClaims
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValue([]);

    await act(async () => {
      render(<DashboardPage />);
    });

    await waitFor(() => screen.getByRole('button', { name: /retry/i }));

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    });

    await waitFor(() => {
      expect(screen.queryByText('Network error')).toBeNull();
    });
  });

  it('shows empty state (not error) when fetch succeeds with no claims', async () => {
    fetchUserClaims.mockResolvedValue([]);

    await act(async () => {
      render(<DashboardPage />);
    });

    await waitFor(() => {
      expect(screen.getByText(/no claims submitted yet/i)).toBeTruthy();
    });
    expect(screen.queryByRole('button', { name: /retry/i })).toBeNull();
  });
});
