const { app, BrowserWindow, ipcMain, clipboard, screen, globalShortcut } = require('electron');
const path = require('path');
const { encode } = require('gpt-tokenizer');

let iconWin, panelWin;
let lastBlurHide = 0;
let dragOffset = { x: 0, y: 0 };

const ICON_SIZE = 64;
const PANEL_W = 380;
const PANEL_H = 480;

function createIcon() {
  const { workArea } = screen.getPrimaryDisplay();
  iconWin = new BrowserWindow({
    width: ICON_SIZE,
    height: ICON_SIZE,
    x: workArea.x + workArea.width - ICON_SIZE - 30,
    y: workArea.y + Math.round(workArea.height / 2),
    frame: false,
    transparent: true,
    resizable: false,
    skipTaskbar: true,
    hasShadow: false,
    alwaysOnTop: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js') }
  });
  iconWin.setAlwaysOnTop(true, 'screen-saver');
  iconWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  iconWin.loadFile('icon.html');
}

function createPanel() {
  panelWin = new BrowserWindow({
    width: PANEL_W,
    height: PANEL_H,
    show: false,
    frame: false,
    resizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js') }
  });
  panelWin.setAlwaysOnTop(true, 'screen-saver');
  panelWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  panelWin.loadFile('panel.html');
  panelWin.on('blur', () => {
    if (panelWin.isVisible()) {
      panelWin.hide();
      lastBlurHide = Date.now();
    }
  });
}

function positionPanel() {
  const ib = iconWin.getBounds();
  const { workArea } = screen.getDisplayNearestPoint({ x: ib.x, y: ib.y });
  let x = ib.x - PANEL_W - 10;            // prefer left of the icon
  if (x < workArea.x) x = ib.x + ICON_SIZE + 10; // otherwise right
  let y = ib.y;
  y = Math.max(workArea.y, Math.min(y, workArea.y + workArea.height - PANEL_H));
  x = Math.max(workArea.x, Math.min(x, workArea.x + workArea.width - PANEL_W));
  panelWin.setBounds({ x, y, width: PANEL_W, height: PANEL_H });
}

function togglePanel() {
  if (panelWin.isVisible()) {
    panelWin.hide();
    return;
  }
  // Clicking the icon blurs (and hides) the panel just before the click lands
  if (Date.now() - lastBlurHide < 250) return;
  positionPanel();
  panelWin.webContents.send('panel-open', clipboard.readText());
  panelWin.show();
  panelWin.focus();
}

app.whenReady().then(() => {
  if (process.platform === 'darwin') app.dock.hide();
  createIcon();
  createPanel();

  globalShortcut.register('CommandOrControl+Shift+T', togglePanel);

  ipcMain.on('toggle-panel', togglePanel);
  ipcMain.on('hide-panel', () => panelWin.hide());
  ipcMain.on('quit', () => app.quit());

  ipcMain.on('drag-start', (_e, { screenX, screenY }) => {
    const b = iconWin.getBounds();
    dragOffset = { x: screenX - b.x, y: screenY - b.y };
    panelWin.hide();
  });
  ipcMain.on('drag-move', (_e, { screenX, screenY }) => {
    iconWin.setBounds({
      x: Math.round(screenX - dragOffset.x),
      y: Math.round(screenY - dragOffset.y),
      width: ICON_SIZE,
      height: ICON_SIZE
    });
  });

  ipcMain.handle('count', (_e, text) => {
    const t = text || '';
    const trimmed = t.trim();
    return {
      tokens: t ? encode(t).length : 0,
      chars: t.length,
      words: trimmed ? trimmed.split(/\s+/).length : 0
    };
  });
  ipcMain.handle('read-clipboard', () => clipboard.readText());
});

app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());
