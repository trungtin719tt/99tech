import express from 'express';
import resourcesRouter from './routes/resources.routes.js';
import { errorHandler } from './middleware/error.middleware.js';

export function createApp() {
  const app = express();
  app.use(express.json());
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/resources', resourcesRouter);
  app.use(errorHandler);
  return app;
}

