import { Router } from 'express';
import { User } from '../models/User.js';
import { Cluster } from '../models/Cluster.js';
import { CheatSheet } from '../models/CheatSheet.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash').lean();
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json({ user });
  } catch {
    return res.status(500).json({ error: 'Failed to load profile' });
  }
});

router.patch('/', async (req, res) => {
  try {
    const { nudgeThreshold, paused, domainDenylist } = req.body || {};
    const updates = {};

    if (nudgeThreshold !== undefined) {
      const num = Number(nudgeThreshold);
      if (!Number.isInteger(num) || num < 1 || num > 100) {
        return res
          .status(400)
          .json({ error: 'nudgeThreshold must be an integer between 1 and 100' });
      }
      updates.nudgeThreshold = num;
    }

    if (paused !== undefined) {
      updates.paused = Boolean(paused);
    }

    if (Array.isArray(domainDenylist)) {
      updates.domainDenylist = domainDenylist
        .map((d) => String(d).trim().toLowerCase())
        .filter(Boolean);
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      { new: true }
    )
      .select('-passwordHash')
      .lean();

    return res.json({ user });
  } catch {
    return res.status(500).json({ error: 'Failed to update settings' });
  }
});

router.delete('/', async (req, res) => {
  try {
    const userId = req.user.id;
    await Promise.all([
      Cluster.deleteMany({ userId }),
      CheatSheet.deleteMany({ userId }),
      User.deleteOne({ _id: userId }),
    ]);
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: 'Failed to delete user data' });
  }
});

export default router;
