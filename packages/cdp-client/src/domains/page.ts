import { CDPConnection } from '../connection';

export interface LayoutMetrics {
  cssLayoutViewport: { pageScaleFactor: number; layoutViewport: { clientWidth: number; clientHeight: number; pageX: number; pageY: number } };
  cssVisualViewport: { pageScaleFactor: number; viewport: { clientWidth: number; clientHeight: number; pageX: number; pageY: number } };
  cssContentSize: { width: number; height: number };
  layoutViewport: { clientWidth: number; clientHeight: number; pageX: number; pageY: number };
  visualViewport: { clientWidth: number; clientHeight: number; pageX: number; pageY: number };
  contentSize: { width: number; height: number };
}

export class PageDomain {
  constructor(private connection: CDPConnection) {}

  async enable(): Promise<void> {
    await this.connection.send('Page.enable');
  }

  async navigate(url: string): Promise<{ frameId: string; loaderId: string }> {
    return this.connection.send('Page.navigate', { url }) as any;
  }

  async getLayoutMetrics(): Promise<LayoutMetrics> {
    return this.connection.send('Page.getLayoutMetrics') as any;
  }

  async captureScreenshot(format: string = 'png', quality: number = 80): Promise<{ data: string }> {
    return this.connection.send('Page.captureScreenshot', { format, quality }) as any;
  }

  async captureSnapshot(): Promise<{ data: string }> {
    return this.connection.send('Page.captureSnapshot') as any;
  }

  async reload(): Promise<void> {
    await this.connection.send('Page.reload');
  }

  async stopLoading(): Promise<void> {
    await this.connection.send('Page.stopLoading');
  }

  async getFrameTree(): Promise<any> {
    return this.connection.send('Page.getFrameTree');
  }
}
