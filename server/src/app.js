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
  app.set('trust proxy', 1);

  const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((s) =>
        s.trim().replace(/\/$/, '')
      )
    : null;

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        const normalized = origin ? origin.replace(/\/$/, '') : '';
        if (
          !origin ||
          !allowedOrigins ||
          allowedOrigins.includes(normalized) ||
          origin.startsWith('chrome-extension://') ||
          origin.startsWith('edge-extension://')
        ) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/', (_, res) => {
    res.json({ name: 'DejaQuery API', status: 'ok' });
  });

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
