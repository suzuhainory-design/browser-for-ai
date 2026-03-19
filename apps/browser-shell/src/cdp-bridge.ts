import { WebContents } from 'electron';
import {
  CDPConnection,
  DOMDomain,
  RuntimeDomain,
  PageDomain,
  AccessibilityDomain,
} from '@mimo/cdp-client';

/**
 * Interface that both CDPConnection and ElectronDebuggerAdapter implement
 */
interface CDPTransport {
  send(method: string, params?: Record<string, unknown>): Promise<Record<string, unknown>>;
  on(event: string, callback: (...args: any[]) => void): void;
  off(event: string, callback: (...args: any[]) => void): void;
  connect(): Promise<void>;
  close(): Promise<void>;
  isConnected(): boolean;
}

export class CDPBridge {
  private transport: CDPTransport | null = null;
  private dom: DOMDomain | null = null;
  private runtime: RuntimeDomain | null = null;
  private page: PageDomain | null = null;
  private accessibility: AccessibilityDomain | null = null;
  private webContents: WebContents | null = null;
  private humanMode = false;

  async initialize(webContents: WebContents): Promise<void> {
    this.webContents = webContents;

    // Use Electron's built-in debugger for CDP
    const debuggerAttached = webContents.debugger.isAttached();
    if (!debuggerAttached) {
      webContents.debugger.attach('1.3');
    }

    // Create a wrapper that uses Electron's debugger instead of raw WebSocket
    const adapter = new ElectronDebuggerAdapter(webContents);
    await adapter.connect();
    this.transport = adapter;

    // Create domain handlers using the adapter as a CDPConnection-compatible object
    this.dom = new DOMDomain(this.transport as unknown as CDPConnection);
    this.runtime = new RuntimeDomain(this.transport as unknown as CDPConnection);
    this.page = new PageDomain(this.transport as unknown as CDPConnection);
    this.accessibility = new AccessibilityDomain(this.transport as unknown as CDPConnection);

    // Enable domains
    await this.page.enable();
  }

  getDOM(): DOMDomain {
    if (!this.dom) throw new Error('CDP not initialized');
    return this.dom;
  }

  getRuntime(): RuntimeDomain {
    if (!this.runtime) throw new Error('CDP not initialized');
    return this.runtime;
  }

  getPage(): PageDomain {
    if (!this.page) throw new Error('CDP not initialized');
    return this.page;
  }

  getAccessibility(): AccessibilityDomain {
    if (!this.accessibility) throw new Error('CDP not initialized');
    return this.accessibility;
  }

  getWebContents(): WebContents | null {
    return this.webContents;
  }

  setHumanMode(enabled: boolean): void {
    this.humanMode = enabled;
    // When human mode is enabled, we allow direct input
    if (this.webContents) {
      if (enabled) {
        this.webContents.executeJavaScript(`
          document.body.style.outline = '3px solid #4CAF50';
        `);
      } else {
        this.webContents.executeJavaScript(`
          document.body.style.outline = '';
        `);
      }
    }
  }

  isHumanMode(): boolean {
    return this.humanMode;
  }

  async getPageInfo(): Promise<{ url: string; title: string }> {
    if (!this.runtime) throw new Error('CDP not initialized');
    const result = await this.runtime.evaluate(`
      JSON.stringify({ url: window.location.href, title: document.title })
    `);
    const info = JSON.parse((result.result.value as string) || '{}');
    return info;
  }

  disconnect(): void {
    if (this.webContents?.debugger.isAttached()) {
      this.webContents.debugger.detach();
    }
  }
}

/**
 * Adapter that wraps Electron's debugger to implement the CDP transport interface
 */
class ElectronDebuggerAdapter implements CDPTransport {
  private webContents: WebContents;
  private eventListeners = new Map<string, Set<Function>>();

  constructor(webContents: WebContents) {
    this.webContents = webContents;
  }

  async connect(): Promise<void> {
    // Electron debugger is already attached in CDPBridge.initialize
    this.webContents.debugger.on('message', (_event: any, method: string, params: any) => {
      const listeners = this.eventListeners.get(method);
      if (listeners) {
        listeners.forEach((cb) => cb(params));
      }
    });
  }

  async send(method: string, params?: Record<string, unknown>): Promise<Record<string, unknown>> {
    const result = await this.webContents.debugger.sendCommand(method, params as any);
    return (result as Record<string, unknown>) || {};
  }

  on(event: string, callback: (...args: any[]) => void): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, new Set());
    }
    this.eventListeners.get(event)!.add(callback);
  }

  off(event: string, callback: (...args: any[]) => void): void {
    this.eventListeners.get(event)?.delete(callback);
  }

  async close(): Promise<void> {
    if (this.webContents.debugger.isAttached()) {
      this.webContents.debugger.detach();
    }
  }

  isConnected(): boolean {
    return this.webContents?.debugger.isAttached() || false;
  }
}
