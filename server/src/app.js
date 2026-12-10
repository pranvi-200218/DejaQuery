import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import syncRoutes from './routes/sync.js';
import clustersRoutes from './routes/clusters.js';
import sheetsRoutes from './routes/sheets.js';
import statsRoutes from './routes/stats.js';
import exportRoutes from './routes/export.js';
import meRoutes from './routes/me.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: process.env.CORS_ORIGIN || true,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_, res) => {
    res.json({ ok: true });
  });

  app.use('/auth', authRoutes);
  app.use('/sync', syncRoutes);
  app.use('/clusters', clustersRoutes);
  app.use('/sheets', sheetsRoutes);
  app.use('/stats', statsRoutes);
  app.use('/export', exportRoutes);
  app.use('/me', meRoutes);

  return app;
}
