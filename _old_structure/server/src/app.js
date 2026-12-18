import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { CLIENT_DIST, UPLOAD_ROOT } from './config/paths.js';
import routes from './routes/index.js';
import { errorHandler, notFound, sanitize } from './middleware/error.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false, // the React build is served from here in production
    })
  );
  app.use(cors({ origin: env.clientUrl, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(sanitize);
  if (!env.isProd) app.use(morgan('dev'));

  fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
  app.use('/uploads', express.static(UPLOAD_ROOT, { maxAge: '7d' }));
  app.use('/uploads', (_req, res) => res.status(404).json({ message: 'File not found' }));

  app.use('/api', routes);
  app.use('/api', notFound);

  // In production the API also serves the built React app.
  if (fs.existsSync(path.join(CLIENT_DIST, 'index.html'))) {
    app.use(express.static(CLIENT_DIST, { maxAge: '1h', index: false }));
    app.get('/{*splat}', (_req, res) => res.sendFile(path.join(CLIENT_DIST, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
