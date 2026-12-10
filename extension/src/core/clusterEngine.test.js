import { describe, it, expect } from 'vitest';
import devData from './devKeywords.json' with { type: 'json' };
import {
  isDevQuery,
  normalize,
  jaccard,
  findOrCreateCluster,
  registerHit,
  shouldNudge,
} from './clusterEngine.js';

describe('devKeywords.json', () => {
  it('contains at least 150 unique developer terms', () => {
    const unique = new Set(devData.keywords.map((k) => k.toLowerCase()));
    expect(unique.size).toBeGreaterThanOrEqual(150);
  });
});

describe('isDevQuery', () => {
  it('returns true for queries containing developer keywords', () => {
    expect(isDevQuery('git rebase interactive')).toBe(true);
    expect(isDevQuery('docker compose networking')).toBe(true);
    expect(isDevQuery('css flexbox center div')).toBe(true);
    expect(isDevQuery('python list sort')).toBe(true);
    expect(isDevQuery('cannot read properties of undefined')).toBe(true);
  });

  it('recognizes special language tokens c++, c#, and .net', () => {
    expect(isDevQuery('c++ vector push_back')).toBe(true);
    expect(isDevQuery('c# async await task')).toBe(true);
    expect(isDevQuery('.net dependency injection')).toBe(true);
  });

  it('drops non-developer searches', () => {
    expect(isDevQuery('best pasta recipe near me')).toBe(false);
    expect(isDevQuery('weather tomorrow')).toBe(false);
    expect(isDevQuery('digital marketing agency')).toBe(false);
    expect(isDevQuery('')).toBe(false);
    expect(isDevQuery('   ')).toBe(false);
    expect(isDevQuery(null)).toBe(false);
  });

  it('uses clickedDomain as an optional fallback signal', () => {
    expect(isDevQuery('weird memory leak issue', 'stackoverflow.com')).toBe(true);
    expect(isDevQuery('weird memory leak issue', 'gist.github.com')).toBe(true);
    expect(isDevQuery('best pasta recipe', 'allrecipes.com')).toBe(false);
  });
});

describe('normalize', () => {
  it('lowercases, removes stopwords, stems, dedupes, and sorts', () => {
    expect(normalize('How to sort a Python list?')).toEqual([
      'list',
      'python',
      'sort',
    ]);
    expect(normalize('sorting python lists')).toEqual([
      'list',
      'python',
      'sort',
    ]);
  });

  it('keeps +, #, and . so c++, c#, and .net survive', () => {
    expect(normalize('C++ vector sorting')).toEqual(['c++', 'sort', 'vector']);
    expect(normalize('C# dictionaries')).toEqual(['c#', 'dictionarie']);
    expect(normalize('.NET Core middleware')).toEqual([
      '.net',
      'core',
      'middleware',
    ]);
  });

  it('does not over-stem css, express, string, or short words', () => {
    expect(normalize('css flexbox grid')).toEqual(['css', 'flexbox', 'grid']);
    expect(normalize('express cors error')).toEqual(['cors', 'error', 'express']);
    expect(normalize('python string split')).toEqual(['python', 'split', 'string']);
  });

  it('handles word-order variants identically', () => {
    const a = normalize('flexbox center div css');
    const b = normalize('css how to center a div using flexbox');
    expect(a).toEqual(b);
  });

  it('returns an empty array for empty or invalid input', () => {
    expect(normalize('')).toEqual([]);
    expect(normalize('how to in the')).toEqual([]);
    expect(normalize(undefined)).toEqual([]);
  });
});

describe('jaccard', () => {
  it('computes exact set similarity', () => {
    expect(jaccard(['a', 'b', 'c'], ['c', 'b', 'a'])).toBe(1);
    expect(jaccard(['a', 'b'], ['c', 'd'])).toBe(0);
    expect(jaccard(['python', 'list', 'sort'], ['python', 'list', 'reverse'])).toBe(0.5);
    expect(jaccard([], [])).toBe(0);
  });
});

describe('findOrCreateCluster', () => {
  it('merges word-order variants into the same cluster', () => {
    const q1 = 'how to sort a python list';
    const q2 = 'python list sorting';

    const first = findOrCreateCluster(normalize(q1), [], q1, {
      id: 'c1',
      now: 1000,
    });
    expect(first.isNew).toBe(true);
    expect(first.cluster.canonical).toBe(q1);

    const second = findOrCreateCluster(normalize(q2), first.clusters, q2, {
      id: 'c2',
      now: 2000,
    });
    expect(second.isNew).toBe(false);
    expect(second.cluster.clientId).toBe('c1');
    expect(second.cluster.canonical).toBe(q1);
    expect(second.clusters).toHaveLength(1);
  });

  it('does NOT merge "python list sort" with "python list reverse"', () => {
    const q1 = 'python list sort';
    const q2 = 'python list reverse';

    const first = findOrCreateCluster(normalize(q1), [], q1, { id: 'c1', now: 1000 });
    const second = findOrCreateCluster(normalize(q2), first.clusters, q2, {
      id: 'c2',
      now: 2000,
    });

    expect(second.isNew).toBe(true);
    expect(second.clusters).toHaveLength(2);
    expect(second.cluster.canonical).toBe(q2);
  });

  it('joins the best-matching cluster when similarity >= 0.6', () => {
    const c1 = findOrCreateCluster(
      normalize('git rebase interactive branch'),
      [],
      'git rebase interactive branch',
      { id: 'c1', now: 1000 }
    ).cluster;

    // 3 of 4 tokens overlap -> 3/4 = 0.75 >= 0.6
    const res = findOrCreateCluster(
      normalize('git rebase interactive'),
      [c1],
      'git rebase interactive',
      { id: 'c2', now: 2000 }
    );
    expect(res.isNew).toBe(false);
    expect(res.cluster.clientId).toBe('c1');
  });
});

describe('registerHit', () => {
  const baseCluster = {
    clientId: 'c1',
    canonical: 'git reset soft',
    tokens: ['git', 'reset', 'soft'],
    count: 0,
    daysSeen: [],
    lastSeen: null,
    status: 'tracking',
    snoozeUntil: null,
    updatedAt: 0,
  };

  it('increments count on first hit and tracks daysSeen', () => {
    const t0 = Date.UTC(2026, 5, 1, 10, 0, 0);
    const updated = registerHit(baseCluster, t0);
    expect(updated.count).toBe(1);
    expect(updated.daysSeen).toEqual(['2026-06-01']);
    expect(updated.lastSeen).toBe(t0);
    expect(baseCluster.count).toBe(0); // pure, no mutation
  });

  it('does NOT increment for query refinements within 30 minutes on the same day', () => {
    const t0 = Date.UTC(2026, 5, 1, 10, 0, 0);
    const t1 = t0 + 10 * 60 * 1000;
    const t2 = t0 + 30 * 60 * 1000; // exactly 30 min (not > 30 min)

    const c1 = registerHit(baseCluster, t0);
    const c2 = registerHit(c1, t1);
    const c3 = registerHit(c2, t2);

    expect(c3.count).toBe(1);
    expect(c3.daysSeen).toEqual(['2026-06-01']);
    expect(c3.lastSeen).toBe(t2);
  });

  it('increments when more than 30 minutes have passed since lastSeen', () => {
    const t0 = Date.UTC(2026, 5, 1, 10, 0, 0);
    const t1 = t0 + 31 * 60 * 1000;

    const c1 = registerHit(baseCluster, t0);
    const c2 = registerHit(c1, t1);

    expect(c2.count).toBe(2);
    expect(c2.daysSeen).toEqual(['2026-06-01']);
  });

  it('increments on a different calendar day even if less than 30 minutes passed', () => {
    const t0 = Date.UTC(2026, 5, 1, 23, 55, 0);
    const t1 = Date.UTC(2026, 5, 2, 0, 5, 0); // 10 minutes later, next UTC day

    const c1 = registerHit(baseCluster, t0);
    const c2 = registerHit(c1, t1);

    expect(c2.count).toBe(2);
    expect(c2.daysSeen).toEqual(['2026-06-01', '2026-06-02']);
  });
});

describe('shouldNudge', () => {
  const now = Date.UTC(2026, 5, 10, 12, 0, 0);

  it('returns false when count is below threshold', () => {
    expect(
      shouldNudge({ count: 4, status: 'tracking', snoozeUntil: null }, 5, now)
    ).toBe(false);
  });

  it('returns true when count >= threshold, status is tracking, and no snooze', () => {
    expect(
      shouldNudge({ count: 5, status: 'tracking', snoozeUntil: null }, 5, now)
    ).toBe(true);
  });

  it('respects snoozeUntil for both tracking and snoozed statuses', () => {
    const future = now + 7 * 24 * 60 * 60 * 1000;
    const past = now - 1000;

    expect(
      shouldNudge({ count: 6, status: 'tracking', snoozeUntil: future }, 5, now)
    ).toBe(false);
    expect(
      shouldNudge({ count: 6, status: 'snoozed', snoozeUntil: future }, 5, now)
    ).toBe(false);

    expect(
      shouldNudge({ count: 6, status: 'tracking', snoozeUntil: past }, 5, now)
    ).toBe(true);
    expect(
      shouldNudge({ count: 6, status: 'snoozed', snoozeUntil: past }, 5, now)
    ).toBe(true);
  });

  it('returns false for sheeted, ignored, or nudged statuses', () => {
    for (const status of ['sheeted', 'ignored', 'nudged']) {
      expect(
        shouldNudge({ count: 10, status, snoozeUntil: null }, 5, now)
      ).toBe(false);
    }
  });
});
