import { FastifyInstance } from 'fastify';
import Database from 'better-sqlite3';
import { WebSocket } from 'ws';

const clients = new Map<string, Set<WebSocket>>();

export function setupWebSocketHandler(fastify: FastifyInstance, db: Database.Database) {
  fastify.get('/ws', { websocket: true }, (connection: any, _request) => {
    const socket: WebSocket = connection.socket;
    let subscribedTaskId: string | null = null;

    console.log('[WS] Client connected');

    socket.on('message', (message: Buffer) => {
      try {
        const data = JSON.parse(message.toString());

        if (data.type === 'subscribe' && data.taskId) {
          subscribedTaskId = data.taskId;
          if (!clients.has(data.taskId)) {
            clients.set(data.taskId, new Set());
          }
          clients.get(data.taskId)!.add(socket);
          console.log(`[WS] Client subscribed to task ${data.taskId}`);
        }

        if (data.type === 'unsubscribe' && data.taskId) {
          clients.get(data.taskId)?.delete(socket);
          subscribedTaskId = null;
        }
      } catch (e) {
        console.error('[WS] Failed to parse message:', e);
      }
    });

    socket.on('close', () => {
      if (subscribedTaskId) {
        clients.get(subscribedTaskId)?.delete(socket);
      }
      console.log('[WS] Client disconnected');
    });

    socket.on('error', (error: Error) => {
      console.error('[WS] Error:', error);
    });
  });
}

export function broadcastToTask(taskId: string, event: string, data: unknown): void {
  const taskClients = clients.get(taskId);
  if (!taskClients) return;

  const message = JSON.stringify({
    type: event,
    taskId,
    timestamp: new Date().toISOString(),
    data,
  });

  for (const client of taskClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  }
}
