import fs from 'node:fs/promises';
import path from 'node:path';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';

export const uploadsRouter = Router();

const uploadSchema = z.object({
  filename: z.string().min(1),
  dataUrl: z.string().startsWith('data:image/'),
});

const MIME_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

/** Accepts a base64 image payload, stores it in UPLOAD_DIR, and returns its public UPLOAD_URL */
uploadsRouter.post('/', async (req, res) => {
  const parsed = uploadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid image filename and dataUrl required' });
    return;
  }

  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(parsed.data.dataUrl);
  if (!match) {
    res.status(400).json({ error: 'Invalid base64 image dataUrl' });
    return;
  }

  const [, mimeType, base64Body] = match;
  const ext = MIME_EXT[mimeType.toLowerCase()] ?? 'png';
  const baseName = path
    .basename(parsed.data.filename, path.extname(parsed.data.filename))
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .slice(0, 40);
  const storedName = `${Date.now()}-${baseName || 'item'}.${ext}`;

  await fs.mkdir(env.uploadDir, { recursive: true });
  await fs.writeFile(path.join(env.uploadDir, storedName), Buffer.from(base64Body, 'base64'));

  res.status(201).json({
    filename: storedName,
    url: `${env.uploadUrl}/${storedName}`,
  });
});

