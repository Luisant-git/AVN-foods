import fs from 'node:fs';
import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { optionalAuth } from './middleware/auth.js';
import { authRouter } from './routes/auth.routes.js';
import { bootstrapRouter } from './routes/bootstrap.routes.js';
import { expensesRouter } from './routes/expenses.routes.js';
import { mastersRouter } from './routes/masters.routes.js';
import { menuRouter } from './routes/menu.routes.js';
import { ordersRouter } from './routes/orders.routes.js';
import { procurementRouter } from './routes/procurement.routes.js';
import { productionRouter } from './routes/production.routes.js';
import { uploadsRouter } from './routes/uploads.routes.js';

export function createApp() {
  const app = express();
  fs.mkdirSync(env.uploadDir, { recursive: true });

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error(`CORS blocked for origin: ${origin}`));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '8mb' }));
  app.use('/uploads', express.static(env.uploadDir));
  app.use(optionalAuth);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'AVN-foods-backend', port: env.port, uploadUrl: env.uploadUrl });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/bootstrap', bootstrapRouter);
  app.use('/api', menuRouter);
  app.use('/api/orders', ordersRouter);
  app.use('/api/production', productionRouter);
  app.use('/api/procurement', procurementRouter);
  app.use('/api/expenses', expensesRouter);
  app.use('/api/masters', mastersRouter);
  app.use('/api/uploads', uploadsRouter);

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[AVN-foods Backend Error]:', err);
    res.status(500).json({ error: err.message || 'Internal Server Error' });
  });

  return app;
}

