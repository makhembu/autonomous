const { GoogleGenAI } = require('@google/genai');

class AgentEngine {
    constructor() {
        this.ai = null;
    }

    init(apiKey) {
        if (!apiKey) {
            console.error('FAILED: API Key is empty or undefined.');
            return;
        }
        console.log('--- Initializing Agent with Key ---');
        try {
            // VERIFIED: @google/genai v1.44+ uses GoogleGenAI constructor
            this.ai = new GoogleGenAI({ apiKey });
            console.log('Agent initialized successfully.');
        } catch (err) {
            console.error('FAILED to initialize GoogleGenAI:', err);
        }
    }

    async processInstruction(instruction) {
        if (!this.ai) {
            throw new Error("Gemini AI not initialized. Please go to Settings and enter a valid API Key.");
        }

        console.log(`AI Processing: ${instruction}`);
        
        const response = await this.ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: instruction,
            config: {
                tools: [{ type: 'google_search' }]
            }
        });

        const text = response.text;
        const needsBrowser = /go to|open website|click|login|post|scroll|browse/i.test(instruction) || 
                           /I need to see|interact/i.test(text);

        return {
            answer: text,
            needsBrowser: needsBrowser,
            sources: response.groundingMetadata?.searchEntryPoint?.htmlContent || null
        };
    }
}

module.exports = new AgentEngine();
