import { Router } from 'express';
import { Cluster } from '../models/Cluster.js';
import { CheatSheet } from '../models/CheatSheet.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/weekly', async (req, res) => {
  try {
    const userId = req.user.id;
    const [clusters, sheets] = await Promise.all([
      Cluster.find({ userId, deleted: { $ne: true } }).lean(),
      CheatSheet.find({ userId, deleted: { $ne: true } }).lean(),
    ]);

    const today = new Date();
    const days = [];
    const dayMap = new Map();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setUTCDate(today.getUTCDate() - i);
      const iso = d.toISOString().slice(0, 10);
      days.push(iso);
      dayMap.set(iso, 0);
    }

    // Aggregate repeat-searches per day across clusters
    const allDaysMap = new Map();
    for (const c of clusters) {
      const seen = Array.isArray(c.daysSeen) ? c.daysSeen : [];
      for (const day of seen) {
        allDaysMap.set(day, (allDaysMap.get(day) || 0) + 1);
        if (dayMap.has(day)) {
          dayMap.set(day, dayMap.get(day) + 1);
        }
      }
    }

    const repeatSearchesPerDay = days.map((date) => ({
      date,
      count: dayMap.get(date) || 0,
    }));

    const top5Clusters = [...clusters]
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
      .map((c) => ({
        clientId: c.clientId,
        canonical: c.canonical,
        count: c.count,
        status: c.status,
      }));

    // Repeats prevented: estimate based on sheeted clusters and their prior repeat rate
    const sheetedClusters = clusters.filter((c) => c.status === 'sheeted');
    const repeatsPrevented = sheetedClusters.reduce(
      (sum, c) => sum + Math.max(1, c.count - 1),
      0
    );

    // Heatmap data across all recorded days
    const heatmap = Array.from(allDaysMap.entries())
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return res.json({
      repeatSearchesPerDay,
      top5Clusters,
      sheetsCreated: sheets.length,
      repeatsPrevented,
      heatmap,
    });
  } catch {
    return res.status(500).json({ error: 'Failed to compute weekly stats' });
  }
});

export default router;
