const http = require('http');

class ManualTestRunner {
    constructor() {
        this.baseUrl = 'http://localhost:3000';
        this.testResults = [];
    }

    async runTests() {
        console.log('🚀 Starting FixItNow Manual Test Validation...\n');
        
        // Test server connectivity
        const serverRunning = await this.testServerConnection();
        
        if (!serverRunning) {
            console.log('❌ Server is not running. Please start with: node server.js');
            return;
        }

        console.log('✅ Server is running on port 3000');
        console.log('✅ Ready to execute manual tests\n');

        this.displayManualTestInstructions();
        this.generateTestChecklist();
    }

    async testServerConnection() {
        return new Promise((resolve) => {
            const req = http.get(this.baseUrl, (res) => {
                resolve(res.statusCode === 200);
            });
            
            req.on('error', () => {
                resolve(false);
            });
            
            req.setTimeout(5000, () => {
                req.destroy();
                resolve(false);
            });
        });
    }

    displayManualTestInstructions() {
        console.log('📋 MANUAL TEST EXECUTION INSTRUCTIONS');
        console.log('=====================================\n');

        const tests = [
            {
                id: 'TC-AUTH-001',
                name: 'User Registration - Valid Data',
                steps: [
                    '1. Open browser and go to http://localhost:3000/register',
                    '2. Fill First Name: "Test"',
                    '3. Fill Last Name: "User"', 
                    '4. Fill Email: "testuser@example.com"',
                    '5. Fill Password: "password123"',
                    '6. Fill Phone: "1234567890"',
                    '7. Click Register button'
                ],
                expected: 'User successfully registered and redirected to dashboard'
            },
            {
                id: 'TC-AUTH-002', 
                name: 'User Registration - Invalid Email',
                steps: [
                    '1. Go to http://localhost:3000/register',
                    '2. Fill all fields but use invalid email: "invalid-email"',
                    '3. Click Register button'
                ],
                expected: 'Error message: "Please provide a valid email"'
            },
            {
                id: 'TC-AUTH-004',
                name: 'User Login - Valid Credentials', 
                steps: [
                    '1. Go to http://localhost:3000/login',
                    '2. Enter registered email',
                    '3. Enter correct password',
                    '4. Click Login button'
                ],
                expected: 'Successful login and redirect to dashboard'
            },
            {
                id: 'TC-UI-001',
                name: 'Home Page Display',
                steps: [
                    '1. Go to http://localhost:3000',
                    '2. Check for FixItNow brand/logo',
                    '3. Check for navigation menu',
                    '4. Check for Login and Sign Up buttons'
                ],
                expected: 'All elements display correctly'
            },
            {
                id: 'TC-UI-004',
                name: 'Login Form Display',
                steps: [
                    '1. Go to http://localhost:3000/login',
                    '2. Check for email input field',
                    '3. Check for password input field', 
                    '4. Check for submit button'
                ],
                expected: 'All form elements display correctly'
            }
        ];

        tests.forEach((test, index) => {
            console.log(`\n${index + 1}. ${test.id}: ${test.name}`);
            console.log('   Steps:');
            test.steps.forEach(step => console.log(`      ${step}`));
            console.log(`   Expected Result: ${test.expected}`);
            console.log('   Status: ⏳ Execute manually and update\n');
        });
    }

    generateTestChecklist() {
        console.log('\n📊 TEST EXECUTION CHECKLIST');
        console.log('============================\n');
        
        const checklist = `
┌─────────────┬──────────────────────────────────────┬──────────┬──────────────┐
│ Test Case   │ Description                          │ Status   │ Result       │
├─────────────┼──────────────────────────────────────┼──────────┼──────────────┤
│ TC-AUTH-001 │ Valid User Registration              │ ⏳ Pending│ ____________ │
│ TC-AUTH-002 │ Invalid Email Registration           │ ⏳ Pending│ ____________ │
│ TC-AUTH-004 │ Valid User Login                     │ ⏳ Pending│ ____________ │
│ TC-UI-001   │ Home Page Display                    │ ⏳ Pending│ ____________ │
│ TC-UI-004   │ Login Form Display                   │ ⏳ Pending│ ____________ │
└─────────────┴──────────────────────────────────────┴──────────┴──────────────┘

Instructions:
- Execute each test case manually by following the steps above
- Mark Status as: ✅ PASS, ❌ FAIL, or ⏸️ SKIP
- Fill in Result with brief description of outcome
- Take screenshots for documentation

Regression Testing:
After making any code changes, re-run ALL tests above and compare results.
        `;
        
        console.log(checklist);
        
        console.log('\n🎥 DEMO VIDEO RECORDING SCRIPT');
        console.log('==============================\n');
        console.log('1. Start recording (Windows Game Bar: Win+G)');
        console.log('2. Open browser to http://localhost:3000');
        console.log('3. Navigate through registration process');
        console.log('4. Demonstrate login functionality');
        console.log('5. Show dashboard/main features');
        console.log('6. Open terminal and show this test runner');
        console.log('7. Explain test cases and results');
        console.log('8. Stop recording (3-7 minutes total)\n');
        
        console.log('📁 Files Created:');
        console.log('- Test Cases: /testing/test-cases.md');
        console.log('- Selenium Tests: /testing/selenium/test/*.js');
        console.log('- Execution Guide: /testing/EXECUTION-INSTRUCTIONS.md');
        console.log('- SRS Documentation: /testing/SRS-Testing-Documentation.md\n');
        
        console.log('✅ Week-XI Milestone Ready for Submission!');
    }
}

// Run if executed directly
if (require.main === module) {
    const runner = new ManualTestRunner();
    runner.runTests().catch(console.error);
}

module.exports = ManualTestRunner;