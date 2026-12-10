import { Router } from 'express';
import { CheatSheet } from '../models/CheatSheet.js';
import { requireAuth } from '../middleware/auth.js';
import { buildZipBuffer } from '../utils/zip.js';

const router = Router();
router.use(requireAuth);

function slugify(title) {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'sheet'
  );
}

router.get('/', async (req, res) => {
  try {
    const sheets = await CheatSheet.find({
      userId: req.user.id,
      deleted: { $ne: true },
    })
      .sort({ updatedAt: -1 })
      .lean();

    if (req.query.format === 'zip') {
      const files = sheets.map((s, idx) => {
        const tagLine =
          Array.isArray(s.tags) && s.tags.length > 0
            ? `Tags: ${s.tags.join(', ')}\n\n`
            : '';
        return {
          name: `${String(idx + 1).padStart(2, '0')}-${slugify(s.title)}.md`,
          content: `# ${s.title}\n\n${tagLine}${s.bodyMd}\n`,
        };
      });

      const zipBuf = buildZipBuffer(files);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="dejaquery-sheets.zip"'
      );
      return res.send(zipBuf);
    }

    return res.json({
      exportedAt: new Date().toISOString(),
      count: sheets.length,
      sheets,
    });
  } catch {
    return res.status(500).json({ error: 'Export failed' });
  }
});

export default router;
