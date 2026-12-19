import { Router } from 'express';
import { Cluster } from '../models/Cluster.js';
import { CheatSheet } from '../models/CheatSheet.js';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const VALID_STATUSES = new Set([
  'tracking',
  'nudged',
  'sheeted',
  'snoozed',
  'ignored',
]);

function clampTimestamp(ts, serverTimeMs) {
  const parsed = ts ? new Date(ts).getTime() : serverTimeMs;
  if (Number.isNaN(parsed)) return new Date(serverTimeMs);
  // Guard against future clock skew (> 5 minutes ahead of server)
  const maxAllowed = serverTimeMs + 5 * 60 * 1000;
  return new Date(Math.min(parsed, maxAllowed));
}

router.post('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const { clusters = [], sheets = [], lastSyncAt = null } = req.body || {};

    if (!Array.isArray(clusters) || !Array.isArray(sheets)) {
      return res
        .status(400)
        .json({ error: 'clusters and sheets must be arrays' });
    }

    const serverTimeMs = Date.now();
    const serverTime = new Date(serverTimeMs);

    for (const incoming of clusters) {
      if (!incoming?.clientId || !incoming?.canonical) continue;
      const incomingUpdatedAt = clampTimestamp(incoming.updatedAt, serverTimeMs);

      const existing = await Cluster.findOne({
        userId,
        clientId: incoming.clientId,
      });

      if (!existing || incomingUpdatedAt >= existing.updatedAt) {
        const status = VALID_STATUSES.has(incoming.status)
          ? incoming.status
          : 'tracking';

        await Cluster.findOneAndUpdate(
          { userId, clientId: incoming.clientId },
          {
            $set: {
              canonical: String(incoming.canonical).trim(),
              tokens: Array.isArray(incoming.tokens) ? incoming.tokens : [],
              count: Math.max(0, Number(incoming.count) || 0),
              daysSeen: Array.isArray(incoming.daysSeen)
                ? incoming.daysSeen
                : [],
              lastSeen: incoming.lastSeen ? new Date(incoming.lastSeen) : null,
              status,
              snoozeUntil: incoming.snoozeUntil
                ? new Date(incoming.snoozeUntil)
                : null,
              deleted: Boolean(incoming.deleted),
              updatedAt: incomingUpdatedAt,
            },
          },
          { upsert: true, new: true }
        );
      }
    }

    for (const incoming of sheets) {
      if (!incoming?.clientId || !incoming?.title) continue;
      const incomingUpdatedAt = clampTimestamp(incoming.updatedAt, serverTimeMs);

      const existing = await CheatSheet.findOne({
        userId,
        clientId: incoming.clientId,
      });

      if (!existing || incomingUpdatedAt >= existing.updatedAt) {
        await CheatSheet.findOneAndUpdate(
          { userId, clientId: incoming.clientId },
          {
            $set: {
              clusterClientId: incoming.clusterClientId || null,
              title: String(incoming.title).trim(),
              bodyMd: typeof incoming.bodyMd === 'string' ? incoming.bodyMd : '',
              tags: Array.isArray(incoming.tags) ? incoming.tags : [],
              deleted: Boolean(incoming.deleted),
              updatedAt: incomingUpdatedAt,
            },
          },
          { upsert: true, new: true }
        );
      }
    }

    const sinceQuery = lastSyncAt
      ? { userId, updatedAt: { $gt: new Date(lastSyncAt) } }
      : { userId };

    const [serverClusters, serverSheets, user] = await Promise.all([
      Cluster.find(sinceQuery).lean(),
      CheatSheet.find(sinceQuery).lean(),
      User.findById(userId)
        .select('nudgeThreshold paused domainDenylist')
        .lean(),
    ]);

    return res.json({
      clusters: serverClusters,
      sheets: serverSheets,
      settings: user
        ? {
            nudgeThreshold: user.nudgeThreshold,
            paused: user.paused,
            domainDenylist: user.domainDenylist || [],
          }
        : null,
      serverTime: serverTime.toISOString(),
    });
  } catch {
    return res.status(500).json({ error: 'Sync failed' });
  }
});

export default router;
