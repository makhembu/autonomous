const { GoogleGenAI } = require('@google/genai');

async function check() {
    const key = process.env.GEMINI_API_KEY || 'DUMMY';
    console.log('Testing with key:', key);

    console.log('\n--- Test 1: Constructor as Object ---');
    try {
        const ai1 = new GoogleGenAI({ apiKey: key });
        console.log('ai1 created. models:', !!ai1.models);
        // We won't call generateContent here with a dummy key as it will fail anyway, 
        // but we want to see if the structure matches what we expect.
    } catch (e) {
        console.log('Test 1 failed:', e.message);
    }

    console.log('\n--- Test 2: Constructor as String ---');
    try {
        const ai2 = new GoogleGenAI(key);
        console.log('ai2 created. models:', !!ai2.models);
    } catch (e) {
        console.log('Test 2 failed:', e.message);
    }

    console.log('\n--- SDK Info ---');
    try {
        const pkg = require('./node_modules/@google/genai/package.json');
        console.log('Version:', pkg.version);
        console.log('Main file:', pkg.main);
    } catch (e) {
        console.log('Could not read package.json');
    }
}

check();
