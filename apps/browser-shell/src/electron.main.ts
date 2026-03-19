import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'path';
import { CDPBridge } from './cdp-bridge';
import { ActionExecutor } from './action-executor';
import { SnapshotCapture } from './snapshot-capture';
import { startShellAPI } from './shell-api';

let mainWindow: BrowserWindow | null = null;
let cdpBridge: CDPBridge | null = null;
let actionExecutor: ActionExecutor | null = null;
let snapshotCapture: SnapshotCapture | null = null;

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3400';

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    title: 'Mimo Browser',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  // Start with about:blank
  mainWindow.loadURL('about:blank');

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

async function initializeCDP(): Promise<void> {
  if (!mainWindow) return;

  try {
    // Get the CDP session from the BrowserWindow
    const webContents = mainWindow.webContents;

    cdpBridge = new CDPBridge();
    await cdpBridge.initialize(webContents);

    actionExecutor = new ActionExecutor(cdpBridge);
    snapshotCapture = new SnapshotCapture(cdpBridge);

    console.log('[Shell] CDP initialized successfully');

    // Start HTTP API for backend communication
    startShellAPI(
      () => actionExecutor,
      () => snapshotCapture,
      () => cdpBridge
    );
  } catch (error) {
    console.error('[Shell] Failed to initialize CDP:', error);
  }
}

// IPC handlers
ipcMain.handle('shell:navigate', async (_event, url: string) => {
  if (!actionExecutor) throw new Error('CDP not initialized');
  return actionExecutor.navigate(url);
});

ipcMain.handle('shell:execute-action', async (_event, action: any) => {
  if (!actionExecutor) throw new Error('CDP not initialized');
  return actionExecutor.execute(action);
});

ipcMain.handle('shell:snapshot', async () => {
  if (!snapshotCapture) throw new Error('CDP not initialized');
  return snapshotCapture.capture();
});

ipcMain.handle('shell:screenshot', async () => {
  if (!snapshotCapture) throw new Error('CDP not initialized');
  return snapshotCapture.captureScreenshot();
});

ipcMain.handle('shell:get-page-info', async () => {
  if (!cdpBridge) throw new Error('CDP not initialized');
  return cdpBridge.getPageInfo();
});

ipcMain.handle('shell:set-human-mode', async (_event, enabled: boolean) => {
  if (!cdpBridge) throw new Error('CDP not initialized');
  cdpBridge.setHumanMode(enabled);
  return { success: true };
});

app.whenReady().then(async () => {
  createWindow();
  await initializeCDP();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (cdpBridge) {
    cdpBridge.disconnect();
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
