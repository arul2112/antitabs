const { app, BrowserWindow, ipcMain, session, globalShortcut } = require('electron');
const path = require('path');

let mainWindow;

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  // Don't exit the app, just log the error
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

function createWindow() {
  try {
    // Get screen dimensions
    const { screen } = require('electron');
    const primaryDisplay = screen.getPrimaryDisplay();
    const { width, height } = primaryDisplay.bounds;

    mainWindow = new BrowserWindow({
      width: width,
      height: height,
      x: 0,
      y: 0,
      frame: false,
      fullscreen: true, // Start in fullscreen mode
      backgroundColor: '#0d0d0d',
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        webviewTag: true,
        sandbox: false,
        enableRemoteModule: false
      },
      show: false // Don't show until ready
    });

    // Show window when ready to prevent visual flash
    mainWindow.once('ready-to-show', () => {
      mainWindow.show();
    });

    mainWindow.loadFile('renderer/index.html').catch((err) => {
      console.error('Failed to load index.html:', err);
    });

    // Open DevTools in development
    if (process.env.NODE_ENV === 'development') {
      // mainWindow.webContents.openDevTools();
    }

    mainWindow.on('closed', () => {
      mainWindow = null;
    });

    // Handle window errors
    mainWindow.webContents.on('crashed', () => {
      console.error('Window crashed');
    });

    mainWindow.webContents.on('unresponsive', () => {
      console.warn('Window became unresponsive');
    });

    mainWindow.webContents.on('responsive', () => {
      console.log('Window became responsive again');
    });
  } catch (error) {
    console.error('Error creating window:', error);
  }

  // Listen for mouse wheel events with modifier keys (wrapped in try-catch)
  try {
    mainWindow.webContents.on('before-input-event', (event, input) => {
      try {
        // Check for Cmd+Option (Mac) or Ctrl+Alt (Windows/Linux) being held
        const isMac = process.platform === 'darwin';
        const modifiersPressed = isMac
          ? (input.meta && input.alt)  // Cmd + Option on Mac
          : (input.control && input.alt);  // Ctrl + Alt on Windows/Linux

        if (modifiersPressed && input.type === 'mouseWheel') {
          // Prevent default and send to renderer
          event.preventDefault();
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('canvas-zoom-wheel', {
              deltaY: input.deltaY,
              x: input.x,
              y: input.y
            });
          }
        }
      } catch (err) {
        console.error('Error in before-input-event:', err);
      }
    });
  } catch (error) {
    console.error('Error setting up input event listener:', error);
  }

  // Set up webview partition for isolation
  try {
    const webviewSession = session.fromPartition('persist:webview');
    webviewSession.setPermissionRequestHandler((webContents, permission, callback) => {
      // Handle permission requests (camera, microphone, etc.)
      const allowedPermissions = ['notifications', 'media', 'geolocation', 'openExternal'];
      if (allowedPermissions.includes(permission)) {
        callback(true);
      } else {
        callback(false);
      }
    });
  } catch (error) {
    console.error('Error setting up webview session:', error);
  }
}

app.whenReady().then(() => {
  try {
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  } catch (error) {
    console.error('Error in app.whenReady:', error);
  }
});

app.on('window-all-closed', () => {
  try {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  } catch (error) {
    console.error('Error in window-all-closed:', error);
  }
});

// Cleanup on quit
app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

// IPC handlers for window operations with error handling
ipcMain.handle('app-minimize', () => {
  try {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.minimize();
    }
  } catch (error) {
    console.error('Error minimizing window:', error);
    throw error;
  }
});

ipcMain.handle('app-maximize', () => {
  try {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isFullScreen()) {
        mainWindow.setFullScreen(false);
      } else {
        mainWindow.setFullScreen(true);
      }
    }
  } catch (error) {
    console.error('Error toggling fullscreen:', error);
    throw error;
  }
});

ipcMain.handle('app-close', () => {
  try {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.close();
    }
  } catch (error) {
    console.error('Error closing window:', error);
    throw error;
  }
});

ipcMain.handle('app-fullscreen', (_event, flag) => {
  try {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.setFullScreen(flag);
    }
  } catch (error) {
    console.error('Error setting fullscreen:', error);
    throw error;
  }
});
