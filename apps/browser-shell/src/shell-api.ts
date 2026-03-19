import { createServer, IncomingMessage, ServerResponse } from 'http';
import { CDPBridge } from './cdp-bridge';
import { ActionExecutor } from './action-executor';
import { SnapshotCapture } from './snapshot-capture';

const SHELL_PORT = parseInt(process.env.SHELL_PORT || '3401', 10);

export function startShellAPI(
  getActionExecutor: () => ActionExecutor | null,
  getSnapshotCapture: () => SnapshotCapture | null,
  getCdpBridge: () => CDPBridge | null
): void {
  const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    // CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const url = req.url || '';

    try {
      // Health check
      if (url === '/health' && req.method === 'GET') {
        const cdp = getCdpBridge();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          status: 'ok',
          cdpConnected: cdp?.getRuntime() != null,
        }));
        return;
      }

      // Execute action
      if (url === '/api/execute' && req.method === 'POST') {
        const body = await readBody(req);
        const action = JSON.parse(body);
        const executor = getActionExecutor();
        if (!executor) {
          res.writeHead(503, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Browser not ready' }));
          return;
        }
        const result = await executor.execute(action);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
        return;
      }

      // Navigate
      if (url === '/api/navigate' && req.method === 'POST') {
        const body = await readBody(req);
        const { url: targetUrl } = JSON.parse(body);
        const executor = getActionExecutor();
        if (!executor) {
          res.writeHead(503, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Browser not ready' }));
          return;
        }
        const result = await executor.navigate(targetUrl);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
        return;
      }

      // Snapshot
      if (url === '/api/snapshot' && req.method === 'GET') {
        const capture = getSnapshotCapture();
        if (!capture) {
          res.writeHead(503, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Browser not ready' }));
          return;
        }
        const result = await capture.capture();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
        return;
      }

      // Screenshot
      if (url === '/api/screenshot' && req.method === 'GET') {
        const capture = getSnapshotCapture();
        if (!capture) {
          res.writeHead(503, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Browser not ready' }));
          return;
        }
        const result = await capture.captureScreenshot();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
        return;
      }

      // Page info
      if (url === '/api/page-info' && req.method === 'GET') {
        const cdp = getCdpBridge();
        if (!cdp) {
          res.writeHead(503, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Browser not ready' }));
          return;
        }
        const info = await cdp.getPageInfo();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(info));
        return;
      }

      // 404
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Not found' }));
    } catch (error: any) {
      console.error('[Shell API] Error:', error);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: error.message }));
    }
  });

  server.listen(SHELL_PORT, '127.0.0.1', () => {
    console.log(`[Shell] API server running on http://localhost:${SHELL_PORT}`);
  });
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}
