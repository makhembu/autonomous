// DOM Elements
const navItems = document.querySelectorAll('.nav-item');
const tabs = document.querySelectorAll('.tab-content');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const chatHistory = document.getElementById('chat-history');
const apiKeyInput = document.getElementById('api-key');
const profilePathInput = document.getElementById('profile-path');
const saveBtn = document.getElementById('save-settings');
const testBtn = document.getElementById('test-settings');
const settingsLogs = document.getElementById('settings-logs');
const profileDisplay = document.getElementById('profile-display');

// Tab Switching Logic
navItems.forEach(item => {
    item.addEventListener('click', () => {
        const targetTab = item.getAttribute('data-tab');
        navItems.forEach(nav => nav.classList.remove('active'));
        tabs.forEach(tab => tab.classList.remove('active'));
        item.classList.add('active');
        document.getElementById(`${targetTab}-tab`).classList.add('active');
        if (targetTab === 'chat') userInput.focus();
    });
});

// Window Controls
document.getElementById('min-btn').addEventListener('click', () => {
    window.electronAPI.windowControl('minimize');
});
document.getElementById('max-btn').addEventListener('click', () => {
    window.electronAPI.windowControl('maximize');
});
document.getElementById('close-btn').addEventListener('click', () => {
    window.electronAPI.windowControl('close');
});

// AI Chat Logic
function appendMessage(role, text) {
    const msg = document.createElement('div');
    msg.className = `message ${role}`;
    msg.textContent = text;
    chatHistory.appendChild(msg);
    chatHistory.scrollTop = chatHistory.scrollHeight;
}

async function handleSend() {
    const text = userInput.value.trim();
    if (!text) return;

    // PRE-FLIGHT CHECK: Ensure API Key is present in the UI
    if (apiKeyInput && !apiKeyInput.value.trim()) {
        appendMessage('assistant', "⚠️ It looks like your Gemini API Key is missing. Please go to the Settings tab to enter and save it.");
        // Switch to settings tab automatically for better UX
        const settingsTab = document.querySelector('[data-tab="settings"]');
        if (settingsTab) settingsTab.click();
        return;
    }

    appendMessage('user', text);
    userInput.value = '';

    const response = await window.electronAPI.invoke('ai-process', text);
    
    if (response.error) {
        let errorMsg = response.error;
        if (errorMsg.includes("Gemini AI not initialized")) {
             errorMsg = "❌ " + errorMsg;
        }
        appendMessage('assistant', errorMsg);
    } else {
        appendMessage('assistant', response.answer);
        if (response.needsBrowser) {
            appendMessage('assistant', "🤖 I've detected this needs browser interaction. Launching automation...");
        }
    }
}

sendBtn.addEventListener('click', handleSend);
userInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
    }
});

// Agent Feedback
window.electronAPI.on('agent-status', (status) => {
    appendMessage('assistant', `🤖 ${status}`);
});

// Settings & Logging Logic
function logSettings(type, msg) {
    if (!settingsLogs) return;
    const entry = document.createElement('div');
    entry.className = `log-entry ${type}`;
    entry.textContent = `[${new Date().toLocaleTimeString()}] ${msg}`;
    settingsLogs.appendChild(entry);
    settingsLogs.scrollTop = settingsLogs.scrollHeight;
}

async function getProfileName(path) {
    if (!path) {
        if (profileDisplay) profileDisplay.textContent = '';
        return;
    }
    const result = await window.electronAPI.invoke('detect-profile', path);
    if (result.success) {
        if (profileDisplay) profileDisplay.textContent = `(Active: ${result.name})`;
        logSettings('info', `Profile detected: ${result.name}`);
    } else {
        if (profileDisplay) profileDisplay.textContent = '(Invalid path)';
    }
}

if (profilePathInput) {
    profilePathInput.addEventListener('input', (e) => {
        getProfileName(e.target.value.trim());
    });
}

saveBtn.addEventListener('click', async () => {
    saveBtn.classList.add('loading');
    logSettings('info', 'Saving configuration...');
    
    const apiKey = apiKeyInput.value.trim();
    const profilePath = profilePathInput.value.trim();
    
    await window.electronAPI.invoke('store-set', 'gemini_api_key', apiKey);
    await window.electronAPI.invoke('store-set', 'browser_profile_path', profilePath);
    
    setTimeout(() => {
        saveBtn.classList.remove('loading');
        logSettings('success', 'Configuration saved to persistent store.');
    }, 500);
});

testBtn.addEventListener('click', async () => {
    const apiKey = apiKeyInput.value.trim();
    if (!apiKey) {
        logSettings('error', 'API Key missing for test.');
        return alert('Please enter an API key first.');
    }

    testBtn.classList.add('loading');
    logSettings('info', 'Testing connection to Gemini API...');

    const result = await window.electronAPI.invoke('test-key', apiKey);
    
    testBtn.classList.remove('loading');

    if (result.success) {
        logSettings('success', 'Connection successful!');
        alert('✅ Connection Successful! Gemini responded: ' + result.text);
    } else {
        logSettings('error', 'Connection failed: ' + result.error);
        alert('❌ Connection Failed: ' + result.error);
    }
});

// Initialization
document.addEventListener('DOMContentLoaded', async () => {
    logSettings('info', 'Renderer initialized.');
    const savedApiKey = await window.electronAPI.invoke('store-get', 'gemini_api_key');
    const savedProfilePath = await window.electronAPI.invoke('store-get', 'browser_profile_path');
    
    if (savedApiKey && apiKeyInput) {
        apiKeyInput.value = savedApiKey;
    }
    if (savedProfilePath && profilePathInput) {
        profilePathInput.value = savedProfilePath;
        getProfileName(savedProfilePath);
    }
});
