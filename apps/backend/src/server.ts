import Fastify from 'fastify';
import websocket from '@fastify/websocket';
import cors from '@fastify/cors';
import { initDatabase } from './database/schema';
import { registerTaskRoutes } from './api/routes/tasks';
import { registerSnapshotRoutes } from './api/routes/snapshots';
import { registerLogRoutes } from './api/routes/logs';
import { registerApprovalRoutes } from './api/routes/approvals';
import { setupWebSocketHandler } from './api/websocket';

const PORT = parseInt(process.env.PORT || '3400', 10);

async function start() {
  const db = initDatabase();

  const fastify = Fastify({
    logger: {
      level: 'info',
    },
  });

  await fastify.register(cors, { origin: '*' });
  await fastify.register(websocket);

  // Register routes
  await registerTaskRoutes(fastify, db);
  await registerSnapshotRoutes(fastify, db);
  await registerLogRoutes(fastify, db);
  await registerApprovalRoutes(fastify, db);

  // WebSocket for live execution streaming
  setupWebSocketHandler(fastify, db);

  // Health check
  fastify.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));

  try {
    await fastify.listen({ port: PORT, host: '0.0.0.0' });
    console.log(`[Backend] Mimo API server running on http://localhost:${PORT}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

start();
