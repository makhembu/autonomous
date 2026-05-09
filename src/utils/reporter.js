const fs = require('fs');
const path = require('path');

class ReportGenerator {
    static generate(task, data) {
        const report = `
# Execution Report: ${task}
Date: ${new Date().toLocaleString()}

## Processed Information
${JSON.stringify(data, null, 2)}

## Final Conclusion
Task completed successfully based on automated analysis.
`;
        const reportsDir = path.join(process.cwd(), 'reports');
        if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir);
        
        const filename = `report_${Date.now()}.md`;
        fs.writeFileSync(path.join(reportsDir, filename), report);
        return filename;
    }
}

module.exports = ReportGenerator;
