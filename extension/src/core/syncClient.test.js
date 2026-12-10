import { describe, it, expect } from 'vitest';
import { performSync, mergeByClientId } from './syncClient.js';

describe('syncClient', () => {
  it('queues items offline without marking them synced', async () => {
    const state = {
      apiBaseUrl: 'http://localhost:4000',
      auth: { token: 'jwt-123', email: 'a@b.com', tokenExpired: false },
      clusters: [{ clientId: 'c1', canonical: 'git', updatedAt: 1000, synced: false }],
      sheets: [],
      lastSyncAt: null,
    };

    const failingFetch = async () => {
      throw new Error('NetworkError');
    };

    const res = await performSync(state, failingFetch);
    expect(res.ok).toBe(false);
    expect(res.offline).toBe(true);
    expect(state.clusters[0].synced).toBe(false);
  });

  it('flags tokenExpired on 401 response', async () => {
    const state = {
      apiBaseUrl: 'http://localhost:4000',
      auth: { token: 'expired-jwt', email: 'a@b.com', tokenExpired: false },
      clusters: [],
      sheets: [],
      lastSyncAt: null,
    };

    const unauthFetch = async () => ({ status: 401, ok: false });
    const res = await performSync(state, unauthFetch);

    expect(res.ok).toBe(false);
    expect(res.tokenExpired).toBe(true);
    expect(res.auth.tokenExpired).toBe(true);
  });

  it('merges server changes and marks local items synced on 200', async () => {
    const merged = mergeByClientId(
      [{ clientId: 'c1', canonical: 'old', updatedAt: 1000, synced: false }],
      [{ clientId: 'c1', canonical: 'newer', updatedAt: 2000 }]
    );
    expect(merged).toHaveLength(1);
    expect(merged[0].canonical).toBe('newer');
    expect(merged[0].synced).toBe(true);
  });
});
