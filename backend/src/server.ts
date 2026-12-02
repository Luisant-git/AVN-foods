import { createApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';

async function main() {
  await prisma.$connect();
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`AVN-foods backend listening on http://localhost:${env.port}`);
  });
}

main().catch((err) => {
  console.error('Failed to start AVN-foods backend:', err);
  process.exit(1);
});

