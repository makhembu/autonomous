// settings.js - Robust Electron Store initialization
const schema = {
	gemini_api_key: {
		type: 'string',
		default: ''
	},
	browser_profile_path: {
		type: 'string',
		default: ''
	}
};

let instance = null;

async function initStore() {
    if (instance) return instance;
    
    console.log('--- Initializing Persistent Store ---');
    try {
        // Handle ESM electron-store in CommonJS
        const { default: Store } = await import('electron-store');
        instance = new Store({ schema });
        console.log('Persistent store initialized.');
        return instance;
    } catch (err) {
        console.error('FAILED to initialize store:', err);
        throw err;
    }
}

module.exports = { initStore };
