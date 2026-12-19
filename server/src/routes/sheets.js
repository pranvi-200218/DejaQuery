import { Router } from 'express';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { CheatSheet } from '../models/CheatSheet.js';
import { Cluster } from '../models/Cluster.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

function buildIdFilter(id, userId) {
  if (mongoose.Types.ObjectId.isValid(id)) {
    return { _id: id, userId };
  }
  return { clientId: id, userId };
}

router.get('/', async (req, res) => {
  try {
    const sheets = await CheatSheet.find({
      userId: req.user.id,
      deleted: { $ne: true },
    })
      .sort({ updatedAt: -1 })
      .lean();
    return res.json({ sheets });
  } catch {
    return res.status(500).json({ error: 'Failed to fetch cheat-sheets' });
  }
});

router.post('/', async (req, res) => {
  try {
    const userId = req.user.id;
    const { clusterClientId = null, clientId, title, bodyMd, tags = [] } =
      req.body || {};

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }
    if (typeof bodyMd !== 'string' || !bodyMd.trim()) {
      return res.status(400).json({ error: 'Markdown body is required' });
    }

    const now = new Date();
    const resolvedClientId = clientId || crypto.randomUUID();

    const sheet = await CheatSheet.findOneAndUpdate(
      { userId, clientId: resolvedClientId },
      {
        $set: {
          clusterClientId,
          title: title.trim(),
          bodyMd: bodyMd.trim(),
          tags: Array.isArray(tags)
            ? tags.map((t) => String(t).trim()).filter(Boolean)
            : [],
          deleted: false,
          updatedAt: now,
        },
      },
      { upsert: true, new: true }
    );

    if (clusterClientId) {
      await Cluster.updateOne(
        { userId, clientId: clusterClientId },
        { $set: { status: 'sheeted', updatedAt: now } }
      );
    }

    return res.status(201).json({ sheet });
  } catch {
    return res.status(500).json({ error: 'Failed to create cheat-sheet' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const { title, bodyMd, tags } = req.body || {};
    const filter = buildIdFilter(req.params.id, userId);

    const sheet = await CheatSheet.findOne(filter);
    if (!sheet || sheet.deleted) {
      return res.status(404).json({ error: 'Cheat-sheet not found' });
    }

    if (typeof title === 'string' && title.trim()) {
      sheet.title = title.trim();
    }
    if (typeof bodyMd === 'string') {
      sheet.bodyMd = bodyMd.trim();
    }
    if (Array.isArray(tags)) {
      sheet.tags = tags.map((t) => String(t).trim()).filter(Boolean);
    }
    sheet.updatedAt = new Date();

    await sheet.save();
    return res.json({ sheet });
  } catch {
    return res.status(500).json({ error: 'Failed to update cheat-sheet' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const userId = req.user.id;
    const filter = buildIdFilter(req.params.id, userId);

    const sheet = await CheatSheet.findOne(filter);
    if (!sheet) {
      return res.status(404).json({ error: 'Cheat-sheet not found' });
    }

    const now = new Date();
    sheet.deleted = true;
    sheet.updatedAt = now;
    await sheet.save();

    if (sheet.clusterClientId) {
      await Cluster.updateOne(
        { userId, clientId: sheet.clusterClientId, status: 'sheeted' },
        { $set: { status: 'tracking', updatedAt: now } }
      );
    }

    return res.json({ ok: true, sheet });
  } catch {
    return res.status(500).json({ error: 'Failed to delete cheat-sheet' });
  }
});

export default router;
