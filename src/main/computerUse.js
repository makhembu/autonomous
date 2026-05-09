const automation = require('./automation');
const { GoogleGenAI } = require('@google/genai');
const ReportGenerator = require('../utils/reporter');

class ComputerUseAgent {
    constructor() {
        this.ai = null;
        this.isProcessing = false;
    }

    init(apiKey) {
        this.ai = new GoogleGenAI({ apiKey });
    }

    async runAgentLoop(instruction, maxSteps = 10, onUpdate = null) {
        if (this.isProcessing) return;
        this.isProcessing = true;

        let steps = 0;
        let done = false;

        // Ensure browser is open
        await automation.init(true); // Start headless

        while (steps < maxSteps && !done) {
            steps++;
            if (onUpdate) onUpdate(`Step ${steps}: Seeing...`);

            const screenshot = await automation.getScreenshot();
            if (!screenshot) {
                if (onUpdate) onUpdate("Error: Could not capture screenshot.");
                break;
            }

            const prompt = `
            Task: ${instruction}
            Current state: You are looking at a screenshot of the browser.
            Objective: Perform the next action to achieve the task.
            
            Available actions:
            - navigate(url)
            - click(selector)
            - type(selector, text)
            - scroll(amount)
            - wait(ms)
            - done(result)

            Respond with a JSON object: { "action": "actionName", "params": { ... } }
            `;

            try {
                const response = await this.ai.models.generateContent({
                    model: "gemini-3-flash-preview",
                    contents: [
                        { role: 'user', parts: [{ text: prompt }] },
                        { role: 'user', parts: [{ inlineData: { data: Buffer.from(screenshot).toString('base64'), mimeType: 'image/jpeg' } }] }
                    ]
                });

                const responseText = response.text;
                // Basic JSON extraction
                const jsonMatch = responseText.match(/\{.*\}/s);
                if (!jsonMatch) {
                    console.log("AI Response was not JSON:", responseText);
                    break;
                }

                const actionData = JSON.parse(jsonMatch[0]);
                
                if (actionData.action === 'done') {
                    if (onUpdate) onUpdate(`Task complete: ${actionData.params.result}`);
                    done = true;
                    break;
                }

                if (onUpdate) onUpdate(`Executing: ${actionData.action}...`);
                const executionResult = await automation.executeAction(actionData.action, actionData.params);

                if (!executionResult.success) {
                    if (onUpdate) onUpdate(`Action failed: ${executionResult.error}. Relaunching in non-headless mode...`);
                    await automation.switchMode(); // Adaptive Headless switch
                }
            } catch (err) {
                console.error("Agent Loop Error:", err);
                if (onUpdate) onUpdate(`Error: ${err.message}`);
                break;
            }
        }

        this.isProcessing = false;
        
        // Generate Report
        const reportFile = ReportGenerator.generate(instruction, { steps_taken: steps, final_status: done ? "Completed" : "Ended early" });
        if (onUpdate) onUpdate(`Agent session ended. Report saved: ${reportFile}`);
    }
}

module.exports = new ComputerUseAgent();
