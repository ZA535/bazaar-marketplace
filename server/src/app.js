import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import morgan from 'morgan';
import { env } from './config/env.js';
import { CLIENT_DIST, UPLOAD_ROOT } from './config/paths.js';
import { errorHandler, notFound } from './middlewares/error.middleware.js';
import { rateLimits, sanitizeInput, securityHeaders, uploadHeaders } from './middlewares/security.middleware.js';
import routes from './routes.js';

export function createApp() {
  const app = express();

  // Number of reverse proxies in front of the app (needed for correct client IPs in rate limits).
  app.set('trust proxy', env.trustProxy);
  app.disable('x-powered-by');
  // "simple" parser: ?a[b]=c stays a plain string instead of becoming an object (blocks query injection).
  app.set('query parser', 'simple');

  app.use(securityHeaders);
  app.use(cors({ origin: env.clientUrl, credentials: true }));
  app.use(express.json({ limit: '200kb' }));
  app.use(sanitizeInput); // strips $operators, dotted keys and __proto__ from body/query/params
  if (!env.isProd) app.use(morgan('dev'));

  // Uploaded images: served as static files, never as HTML/scripts.
  fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
  app.use('/uploads', uploadHeaders, express.static(UPLOAD_ROOT, { maxAge: '7d', dotfiles: 'deny', index: false }));
  app.use('/uploads', (_req, res) => res.status(404).json({ message: 'File not found' }));

  app.use('/api', rateLimits.api, routes);
  app.use('/api', notFound);

  // In production the API also serves the built React app.
  if (fs.existsSync(path.join(CLIENT_DIST, 'index.html'))) {
    app.use(express.static(CLIENT_DIST, { maxAge: '1h', index: false }));
    app.get('/{*splat}', (_req, res) => res.sendFile(path.join(CLIENT_DIST, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
