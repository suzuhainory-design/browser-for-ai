import WebSocket from 'ws';

export interface CDPMessage {
  id?: number;
  method?: string;
  params?: Record<string, unknown>;
  result?: Record<string, unknown>;
  error?: { code: number; message: string };
}

export type CDPEventCallback = (params: Record<string, unknown>) => void;
export type CDPResponseCallback = (result: Record<string, unknown>, error?: { code: number; message: string }) => void;

export class CDPConnection {
  private ws: WebSocket | null = null;
  private messageId = 0;
  private pendingRequests = new Map<number, CDPResponseCallback>();
  private eventListeners = new Map<string, Set<CDPEventCallback>>();
  private connected = false;
  private url: string;

  constructor(url: string) {
    this.url = url;
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.url);

      this.ws.on('open', () => {
        this.connected = true;
        resolve();
      });

      this.ws.on('message', (data: WebSocket.Data) => {
        try {
          const message: CDPMessage = JSON.parse(data.toString());
          this.handleMessage(message);
        } catch (e) {
          console.error('Failed to parse CDP message:', e);
        }
      });

      this.ws.on('error', (error: Error) => {
        console.error('CDP WebSocket error:', error);
        reject(error);
      });

      this.ws.on('close', () => {
        this.connected = false;
        this.pendingRequests.forEach((cb) =>
          cb({}, { code: -1, message: 'Connection closed' })
        );
        this.pendingRequests.clear();
      });
    });
  }

  private handleMessage(message: CDPMessage): void {
    if (message.id !== undefined && this.pendingRequests.has(message.id)) {
      const callback = this.pendingRequests.get(message.id)!;
      this.pendingRequests.delete(message.id);
      callback(message.result || {}, message.error);
    } else if (message.method) {
      const listeners = this.eventListeners.get(message.method);
      if (listeners) {
        listeners.forEach((cb) => cb(message.params || {}));
      }
    }
  }

  async send(method: string, params?: Record<string, unknown>): Promise<Record<string, unknown>> {
    return new Promise((resolve, reject) => {
      if (!this.ws || !this.connected) {
        reject(new Error('CDP connection not established'));
        return;
      }

      const id = ++this.messageId;
      const message: CDPMessage = { id, method, params };

      this.pendingRequests.set(id, (result, error) => {
        if (error) {
          reject(new Error(`CDP Error: ${error.message} (${error.code})`));
        } else {
          resolve(result);
        }
      });

      this.ws.send(JSON.stringify(message), (err) => {
        if (err) {
          this.pendingRequests.delete(id);
          reject(err);
        }
      });
    });
  }

  on(event: string, callback: CDPEventCallback): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, new Set());
    }
    this.eventListeners.get(event)!.add(callback);
  }

  off(event: string, callback: CDPEventCallback): void {
    this.eventListeners.get(event)?.delete(callback);
  }

  async close(): Promise<void> {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
      this.connected = false;
    }
  }

  isConnected(): boolean {
    return this.connected;
  }
}
