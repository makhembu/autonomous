const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

class AutomationManager {
    constructor() {
        this.context = null;
        this.browser = null;
        this.isHeadless = true;
    }

    async init(headless = true, profilePath = null) {
        if (this.context) {
            await this.context.close();
        }

        this.isHeadless = headless;
        const userDataDir = profilePath || path.join(process.cwd(), 'browser_data');

        if (!fs.existsSync(userDataDir)) {
            fs.mkdirSync(userDataDir, { recursive: true });
        }

        console.log(`Launching browser: headless=${headless}, profile=${userDataDir}`);
        
        this.context = await chromium.launchPersistentContext(userDataDir, {
            headless: headless,
            viewport: { width: 1280, height: 720 },
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            args: ['--enable-viewport-meta', '--no-sandbox']
        });

        return this.context;
    }

    async getScreenshot() {
        if (!this.context) return null;
        const pages = this.context.pages();
        if (pages.length === 0) return null;
        return await pages[0].screenshot({ type: 'jpeg', quality: 80 });
    }

    async executeAction(actionType, params) {
        if (!this.context) return { success: false, error: 'Browser not initialized' };
        const page = this.context.pages()[0] || await this.context.newPage();

        try {
            switch (actionType) {
                case 'navigate':
                    await page.goto(params.url, { waitUntil: 'networkidle' });
                    break;
                case 'click':
                    await page.click(params.selector);
                    break;
                case 'type':
                    await page.fill(params.selector, params.text);
                    break;
                case 'scroll':
                    await page.mouse.wheel(0, params.amount || 500);
                    break;
                case 'wait':
                    await page.waitForTimeout(params.ms || 1000);
                    break;
            }
            return { success: true };
        } catch (err) {
            console.error(`Automation Action Failed: ${err.message}`);
            return { success: false, error: err.message };
        }
    }

    async switchMode() {
        console.log('Switching browser mode (Adaptive Headless)...');
        return await this.init(!this.isHeadless);
    }
}

module.exports = new AutomationManager();
