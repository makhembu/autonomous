const { GoogleGenAI } = require('@google/genai');

async function test() {
    console.log('Testing SDK version and structure...');
    try {
        console.log('GoogleGenAI:', typeof GoogleGenAI);
        const genAI = new GoogleGenAI('DUMMY_KEY');
        console.log('genAI properties:', Object.keys(genAI));
        
        if (genAI.getGenerativeModel) {
            console.log('Looks like standard @google/generative-ai SDK');
            const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
            console.log('Model properties:', Object.keys(model));
        } else if (genAI.models) {
            console.log('Looks like custom/experimental SDK');
            console.log('genAI.models properties:', Object.keys(genAI.models));
        }
    } catch (err) {
        console.error('Test failed:', err);
    }
}

test();
