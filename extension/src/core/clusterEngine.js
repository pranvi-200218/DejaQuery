import devData from './devKeywords.json' with { type: 'json' };

const DEV_KEYWORDS = new Set(devData.keywords.map((k) => k.toLowerCase()));
const DEV_DOMAINS = devData.devDomains.map((d) => d.toLowerCase());

const STOPWORDS = new Set([
  'how',
  'to',
  'in',
  'the',
  'a',
  'an',
  'do',
  'i',
  'can',
  'what',
  'is',
  'with',
  'for',
  'using',
  'on',
  'of',
]);

const THIRTY_MINUTES_MS = 30 * 60 * 1000;
const SIMILARITY_THRESHOLD = 0.6;
const STEM_EXCEPTIONS = new Set([
  'string',
  'spring',
  'cors',
  'https',
  'axios',
  'devops',
]);

function stemToken(token) {
  if (STEM_EXCEPTIONS.has(token)) {
    return token;
  }
  if (token.length > 5 && token.endsWith('ing')) {
    return token.slice(0, -3);
  }
  if (token.length > 4 && token.endsWith('ed')) {
    return token.slice(0, -2);
  }
  if (
    token.length > 3 &&
    token.endsWith('s') &&
    !/(ss|us|is)$/.test(token) &&
    !token.endsWith('.js') &&
    !token.endsWith('.ts')
  ) {
    return token.slice(0, -1);
  }
  return token;
}

function toTimestamp(now) {
  return now instanceof Date ? now.getTime() : Number(now);
}

function toCalendarDay(timestampMs) {
  return new Date(timestampMs).toISOString().slice(0, 10);
}

function generateId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `cl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Checks whether a search query is developer-related based on the bundled
 * keyword list or an optional clicked result domain.
 */
export function isDevQuery(q, clickedDomain) {
  if (typeof q !== 'string' || !q.trim()) {
    return false;
  }

  if (typeof clickedDomain === 'string' && clickedDomain.trim()) {
    const domain = clickedDomain.trim().toLowerCase();
    const isKnownDevDomain = DEV_DOMAINS.some(
      (d) => domain === d || domain.endsWith(`.${d}`)
    );
    if (isKnownDevDomain) {
      return true;
    }
  }

  const cleaned = q
    .toLowerCase()
    .replace(/[^a-z0-9+#.\-\s]/g, ' ')
    .trim();

  if (!cleaned) {
    return false;
  }

  const rawTokens = cleaned.split(/\s+/);
  for (const raw of rawTokens) {
    const token = raw.endsWith('.') && raw.length > 1 ? raw.slice(0, -1) : raw;
    if (!token) continue;
    if (DEV_KEYWORDS.has(token)) {
      return true;
    }
    if (token.includes('-')) {
      const parts = token.split('-').filter(Boolean);
      if (parts.some((p) => DEV_KEYWORDS.has(p))) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Normalizes a query into a sorted, deduplicated array of stemmed tokens.
 * Preserves '+', '#', and '.' so 'c++', 'c#', and '.net' survive.
 */
export function normalize(q) {
  if (typeof q !== 'string' || !q.trim()) {
    return [];
  }

  const cleaned = q
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s]/g, ' ')
    .trim();

  if (!cleaned) {
    return [];
  }

  const result = new Set();
  for (const raw of cleaned.split(/\s+/)) {
    const token = raw.endsWith('.') && raw.length > 1 ? raw.slice(0, -1) : raw;
    if (!token || STOPWORDS.has(token)) {
      continue;
    }
    const stemmed = stemToken(token);
    if (stemmed && !STOPWORDS.has(stemmed)) {
      result.add(stemmed);
    }
  }

  return Array.from(result).sort();
}

/**
 * Computes Jaccard set similarity |A ∩ B| / |A ∪ B| between two token arrays.
 */
export function jaccard(a, b) {
  const setA = new Set(a);
  const setB = new Set(b);

  if (setA.size === 0 && setB.size === 0) {
    return 0;
  }

  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) {
      intersection += 1;
    }
  }

  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Joins the best-matching cluster if Jaccard similarity >= 0.6,
 * otherwise creates a new cluster with canonical = first phrasing seen.
 */
export function findOrCreateCluster(tokens, clusters = [], canonical = '', options = {}) {
  let bestCluster = null;
  let bestScore = 0;

  for (const cluster of clusters) {
    const score = jaccard(tokens, cluster.tokens);
    if (score > bestScore) {
      bestScore = score;
      bestCluster = cluster;
    }
  }

  if (bestCluster && bestScore >= SIMILARITY_THRESHOLD) {
    return {
      cluster: bestCluster,
      clusters,
      isNew: false,
    };
  }

  const now = options.now ?? Date.now();
  const newCluster = {
    clientId: options.id ?? generateId(),
    canonical: (typeof canonical === 'string' && canonical.trim()) || tokens.join(' '),
    tokens: [...tokens],
    count: 0,
    daysSeen: [],
    lastSeen: null,
    status: 'tracking',
    snoozeUntil: null,
    updatedAt: now,
  };

  return {
    cluster: newCluster,
    clusters: [...clusters, newCluster],
    isNew: true,
  };
}

/**
 * Registers a search hit on a cluster. Increments count only if it is the first
 * hit, more than 30 minutes have passed since lastSeen, or it is a different
 * calendar day.
 */
export function registerHit(cluster, now = Date.now()) {
  const nowMs = toTimestamp(now);
  const day = toCalendarDay(nowMs);

  const isFirstHit = cluster.lastSeen == null;
  const moreThan30Min = !isFirstHit && nowMs - cluster.lastSeen > THIRTY_MINUTES_MS;
  const differentDay = !isFirstHit && toCalendarDay(cluster.lastSeen) !== day;

  const shouldIncrement = isFirstHit || moreThan30Min || differentDay;
  const count = shouldIncrement ? cluster.count + 1 : cluster.count;
  const daysSeen = cluster.daysSeen.includes(day)
    ? cluster.daysSeen
    : [...cluster.daysSeen, day];

  return {
    ...cluster,
    count,
    daysSeen,
    lastSeen: nowMs,
    updatedAt: nowMs,
  };
}

/**
 * Returns true when count >= threshold, status is 'tracking' (or an expired
 * 'snoozed' status), and snoozeUntil has passed.
 */
export function shouldNudge(cluster, threshold = 5, now = Date.now()) {
  if (!cluster || cluster.count < threshold) {
    return false;
  }

  const nowMs = toTimestamp(now);

  if (cluster.status === 'tracking') {
    return cluster.snoozeUntil == null || nowMs >= cluster.snoozeUntil;
  }

  if (cluster.status === 'snoozed') {
    return cluster.snoozeUntil != null && nowMs >= cluster.snoozeUntil;
  }

  return false;
}
