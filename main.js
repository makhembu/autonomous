const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const automation = require('./src/main/automation');
const agent = require('./src/main/agent');
const computerUse = require('./src/main/computerUse');
const { initStore } = require('./src/main/settings');

let mainWindow;
let liveWindow;
let store;

function createLiveWindow() {
  if (liveWindow) return;
  liveWindow = new BrowserWindow({
    width: 600,
    height: 400,
    frame: true,
    title: 'Gemini Live Monitoring',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });
  liveWindow.loadFile('src/renderer/live.html');
  liveWindow.on('closed', () => liveWindow = null);
}

async function createWindow() {
  store = await initStore();
  
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    frame: false,
    titleBarStyle: 'hidden',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    backgroundColor: '#0f172a',
  });

  mainWindow.loadFile('src/renderer/index.html');

  // Handle window controls
  ipcMain.on('window-control', (event, action) => {
    switch (action) {
      case 'minimize':
        mainWindow.minimize();
        break;
      case 'maximize':
        if (mainWindow.isMaximized()) {
          mainWindow.unmaximize();
        } else {
          mainWindow.maximize();
        }
        break;
      case 'close':
        mainWindow.close();
        break;
    }
  });

  // AI & Automation IPC
  ipcMain.on('init-agent', (event, apiKey) => {
    agent.init(apiKey);
    computerUse.init(apiKey);
  });

  ipcMain.handle('ai-process', async (event, instruction) => {
    try {
      const result = await agent.processInstruction(instruction);
      
      if (result.needsBrowser) {
        createLiveWindow();
        // Trigger computer use loop in background
        computerUse.runAgentLoop(instruction, 10, (status) => {
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('agent-status', status);
          }
          if (liveWindow && !liveWindow.isDestroyed()) {
             // Pass state to live window
             liveWindow.webContents.send('live-update', { status });
          }
        });
      }
      
      return result;
    } catch (err) {
      return { error: err.message };
    }
  });

  ipcMain.handle('test-key', async (event, apiKey) => {
    try {
      const { GoogleGenAI } = require('@google/genai');
      const ai = new GoogleGenAI({ apiKey });
      const result = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: "test"
      });
      if (result.success) {
        // PROACTIVE: If test is successful, initialize the actual agent instance
        agent.init(apiKey);
        computerUse.init(apiKey);
        return { success: true, text: result.text };
      }
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('detect-profile', async (event, profilePath) => {
    try {
      const fs = require('fs');
      const path = require('path');
      const prefPath = path.join(profilePath, 'Preferences');
      
      if (!fs.existsSync(prefPath)) {
        return { success: false, error: 'Not a valid profile directory' };
      }

      const data = JSON.parse(fs.readFileSync(prefPath, 'utf8'));
      const profileName = data.profile?.name || data.account_info?.[0]?.full_name || path.basename(profilePath);
      
      return { success: true, name: profileName };
    } catch (err) {
      return { success: false, error: 'Could not parse profile data' };
    }
  });

  // Persistent Store IPC
  ipcMain.handle('store-get', (event, key) => {
    return store.get(key);
  });

  ipcMain.handle('store-set', (event, key, value) => {
    if (value === null || value === undefined) {
      store.delete(key);
    } else {
      store.set(key, value);
    }
    // If API key is updated, re-init agent
    if (key === 'gemini_api_key' && value) {
      agent.init(value);
      computerUse.init(value);
    }
  });

  ipcMain.handle('browser-action', async (event, action) => {
    return await automation.executeAction(action.type, action.params);
  });
}

app.whenReady().then(async () => {
  await createWindow();

  // Initialize agents with saved key if exists
  const savedKey = store.get('gemini_api_key');
  if (savedKey) {
    console.log('--- Initializing Agents from Saved Configuration ---');
    agent.init(savedKey);
    computerUse.init(savedKey);
  } else {
    console.log('--- No Saved API Key Found - Agents Pending Initialization ---');
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
