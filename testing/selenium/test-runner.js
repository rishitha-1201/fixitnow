const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

class TestRunner {
    constructor() {
        this.testResults = {
            totalTests: 0,
            passedTests: 0,
            failedTests: 0,
            skippedTests: 0,
            testSuites: {}
        };
        this.startTime = null;
        this.endTime = null;
    }

    async runAllTests() {
        console.log('🚀 Starting FixItNow Test Suite...');
        this.startTime = new Date();

        try {
            // Check if dependencies are installed
            if (!fs.existsSync(path.join(__dirname, 'node_modules'))) {
                console.log('📦 Installing dependencies...');
                await this.runCommand('npm install');
            }

            // Run individual test suites
            await this.runTestSuite('Authentication Tests', 'npm run test-auth');
            await this.runTestSuite('UI Tests', 'npm run test-ui');
            await this.runTestSuite('Regression Tests', 'npm run test-regression');

            this.endTime = new Date();
            this.generateReport();

        } catch (error) {
            console.error('❌ Test execution failed:', error.message);
            process.exit(1);
        }
    }

    async runTestSuite(suiteName, command) {
        console.log(`\n🧪 Running ${suiteName}...`);
        
        try {
            const result = await this.runCommand(command);
            this.testResults.testSuites[suiteName] = {
                status: 'passed',
                output: result,
                timestamp: new Date().toISOString()
            };
            console.log(`✅ ${suiteName} completed successfully`);
        } catch (error) {
            this.testResults.testSuites[suiteName] = {
                status: 'failed',
                error: error.message,
                timestamp: new Date().toISOString()
            };
            console.log(`❌ ${suiteName} failed:`, error.message);
        }
    }

    runCommand(command) {
        return new Promise((resolve, reject) => {
            exec(command, { cwd: __dirname }, (error, stdout, stderr) => {
                if (error) {
                    reject(error);
                } else {
                    resolve(stdout);
                }
            });
        });
    }

    generateReport() {
        const duration = this.endTime - this.startTime;
        const reportContent = this.createHtmlReport(duration);
        
        const reportPath = path.join(__dirname, 'test-report.html');
        fs.writeFileSync(reportPath, reportContent);
        
        console.log(`\n📊 Test Report Generated: ${reportPath}`);
        console.log(`⏱️ Total execution time: ${Math.round(duration / 1000)}s`);
        
        this.printSummary();
    }

    createHtmlReport(duration) {
        const passedSuites = Object.values(this.testResults.testSuites).filter(s => s.status === 'passed').length;
        const failedSuites = Object.values(this.testResults.testSuites).filter(s => s.status === 'failed').length;
        
        return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>FixItNow Test Report</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; background-color: #f5f5f5; }
        .container { max-width: 1200px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .header { text-align: center; margin-bottom: 30px; }
        .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 30px; }
        .summary-card { padding: 20px; border-radius: 8px; text-align: center; color: white; }
        .passed { background-color: #28a745; }
        .failed { background-color: #dc3545; }
        .total { background-color: #007bff; }
        .duration { background-color: #6c757d; }
        .test-suite { margin-bottom: 20px; border: 1px solid #ddd; border-radius: 8px; overflow: hidden; }
        .suite-header { padding: 15px; background-color: #f8f9fa; font-weight: bold; }
        .suite-content { padding: 15px; }
        .status-passed { color: #28a745; }
        .status-failed { color: #dc3545; }
        .error-details { background-color: #f8d7da; padding: 10px; border-radius: 4px; margin-top: 10px; }
        .timestamp { color: #6c757d; font-size: 0.9em; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>FixItNow Selenium Test Report</h1>
            <p>Generated on: ${new Date().toLocaleString()}</p>
        </div>
        
        <div class="summary">
            <div class="summary-card total">
                <h3>${Object.keys(this.testResults.testSuites).length}</h3>
                <p>Total Test Suites</p>
            </div>
            <div class="summary-card passed">
                <h3>${passedSuites}</h3>
                <p>Passed Suites</p>
            </div>
            <div class="summary-card failed">
                <h3>${failedSuites}</h3>
                <p>Failed Suites</p>
            </div>
            <div class="summary-card duration">
                <h3>${Math.round(duration / 1000)}s</h3>
                <p>Total Duration</p>
            </div>
        </div>

        <div class="test-results">
            <h2>Test Suite Results</h2>
            ${Object.entries(this.testResults.testSuites).map(([suiteName, result]) => `
                <div class="test-suite">
                    <div class="suite-header">
                        <span class="status-${result.status}">${result.status === 'passed' ? '✅' : '❌'}</span>
                        ${suiteName}
                        <span class="timestamp">${new Date(result.timestamp).toLocaleString()}</span>
                    </div>
                    <div class="suite-content">
                        ${result.status === 'failed' ? `
                            <div class="error-details">
                                <strong>Error:</strong> ${result.error}
                            </div>
                        ` : `
                            <p class="status-passed">All tests in this suite completed successfully</p>
                        `}
                    </div>
                </div>
            `).join('')}
        </div>
    </div>
</body>
</html>`;
    }

    printSummary() {
        const passedSuites = Object.values(this.testResults.testSuites).filter(s => s.status === 'passed').length;
        const failedSuites = Object.values(this.testResults.testSuites).filter(s => s.status === 'failed').length;
        
        console.log('\n📋 TEST SUMMARY');
        console.log('================');
        console.log(`Total Test Suites: ${Object.keys(this.testResults.testSuites).length}`);
        console.log(`Passed: ${passedSuites}`);
        console.log(`Failed: ${failedSuites}`);
        console.log(`Success Rate: ${Math.round((passedSuites / Object.keys(this.testResults.testSuites).length) * 100)}%`);
    }
}

// Run tests if this file is executed directly
if (require.main === module) {
    const runner = new TestRunner();
    runner.runAllTests().catch(console.error);
}

module.exports = TestRunner;