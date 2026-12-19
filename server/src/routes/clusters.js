import { Router } from 'express';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { Cluster } from '../models/Cluster.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  try {
    const sortField = req.query.sort === 'count' ? { count: -1 } : { updatedAt: -1 };
    const clusters = await Cluster.find({
      userId: req.user.id,
      deleted: { $ne: true },
    })
      .sort(sortField)
      .lean();
    return res.json({ clusters });
  } catch {
    return res.status(500).json({ error: 'Failed to fetch clusters' });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const { action, days = 7, targetClusterId, newCanonical, tokens } =
      req.body || {};

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: 'Invalid cluster id' });
    }

    const cluster = await Cluster.findOne({ _id: req.params.id, userId });
    if (!cluster) {
      return res.status(404).json({ error: 'Cluster not found' });
    }

    const now = new Date();

    if (action === 'snooze') {
      const daysNum = Number(days);
      if (!Number.isFinite(daysNum) || daysNum < 1 || daysNum > 365) {
        return res
          .status(400)
          .json({ error: 'days must be between 1 and 365' });
      }
      cluster.status = 'snoozed';
      cluster.snoozeUntil = new Date(
        now.getTime() + daysNum * 24 * 60 * 60 * 1000
      );
      cluster.updatedAt = now;
      await cluster.save();
      return res.json({ cluster });
    }

    if (action === 'ignore') {
      cluster.status = 'ignored';
      cluster.updatedAt = now;
      await cluster.save();
      return res.json({ cluster });
    }

    if (action === 'merge') {
      if (
        !targetClusterId ||
        !mongoose.Types.ObjectId.isValid(targetClusterId)
      ) {
        return res
          .status(400)
          .json({ error: 'Valid targetClusterId is required' });
      }
      const target = await Cluster.findOne({ _id: targetClusterId, userId });
      if (!target) {
        return res.status(404).json({ error: 'Target cluster not found' });
      }

      target.count += cluster.count;
      target.daysSeen = Array.from(
        new Set([...target.daysSeen, ...cluster.daysSeen])
      ).sort();
      target.tokens = Array.from(
        new Set([...target.tokens, ...cluster.tokens])
      ).sort();
      if (
        cluster.lastSeen &&
        (!target.lastSeen || cluster.lastSeen > target.lastSeen)
      ) {
        target.lastSeen = cluster.lastSeen;
      }
      target.updatedAt = now;
      await target.save();

      cluster.deleted = true;
      cluster.updatedAt = now;
      await cluster.save();

      return res.json({ cluster: target, mergedFromId: cluster._id });
    }

    if (action === 'split') {
      const splitTokens = Array.isArray(tokens)
        ? tokens
        : cluster.tokens.slice(Math.ceil(cluster.tokens.length / 2));
      const remainingTokens = cluster.tokens.filter(
        (t) => !splitTokens.includes(t)
      );

      cluster.tokens = remainingTokens;
      cluster.updatedAt = now;
      await cluster.save();

      const newCluster = await Cluster.create({
        userId,
        clientId: crypto.randomUUID(),
        canonical: newCanonical || splitTokens.join(' ') || cluster.canonical,
        tokens: splitTokens,
        count: Math.max(1, Math.floor(cluster.count / 2)),
        daysSeen: cluster.daysSeen,
        lastSeen: cluster.lastSeen,
        status: 'tracking',
        updatedAt: now,
      });

      return res.json({ cluster, splitCluster: newCluster });
    }

    return res.status(400).json({ error: 'Invalid cluster action' });
  } catch {
    return res.status(500).json({ error: 'Failed to update cluster' });
  }
});

export default router;
