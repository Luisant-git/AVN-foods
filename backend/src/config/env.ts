import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config();

const rawOrigins = (process.env.FRONTEND_URL ?? 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const port = Number(process.env.PORT ?? 5000);

export const env = {
  port,
  jwtSecret: process.env.JWT_SECRET ?? 'your-jwt-secret-key',
  databaseUrl:
    process.env.DATABASE_URL ??
    'postgresql://postgres:root@localhost:5432/AVN-foods?schema=public',
  uploadUrl: (process.env.UPLOAD_URL ?? `http://localhost:${port}/uploads`).replace(/\/$/, ''),
  uploadDir: path.resolve(process.cwd(), 'uploads'),
  allowedOrigins: Array.from(
    new Set([
      ...rawOrigins,
      'http://localhost:3000',
      'http://localhost:5173',
      'http://localhost:5174',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:5173',
      'http://127.0.0.1:5174',
    ])
  ),
};

