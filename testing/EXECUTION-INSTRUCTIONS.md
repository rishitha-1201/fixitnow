# FixItNow Testing Execution Instructions

## 🚀 Complete Testing Execution Guide

### Prerequisites
1. **FixItNow Application Running**: 
   ```bash
   cd "C:\Users\rishi\OneDrive\Desktop\FixitNow"
   node server.js
   ```
   ✅ Verify: Server should show "Server running on port 3000" and "MongoDB Connected"

2. **Chrome Browser Installed**: Selenium tests require Chrome browser

### Manual Testing Execution

#### Step 1: System Validation Tests (Manual)
Navigate to `http://localhost:3000` and execute these tests:

**Authentication Tests:**
- ✅ **TC-AUTH-001**: Register with valid data
  - Go to `/register`, fill form with valid data, submit
  - Expected: Successful registration and redirect
  
- ✅ **TC-AUTH-002**: Register with invalid email  
  - Go to `/register`, enter "invalid-email" in email field
  - Expected: Error message about invalid email

- ✅ **TC-AUTH-004**: Login with valid credentials
  - Go to `/login`, enter registered credentials
  - Expected: Successful login and dashboard access

**UI Tests:**
- ✅ **TC-UI-001**: Home page displays correctly
  - Visit `http://localhost:3000`
  - Expected: Navigation, FixItNow brand, login/signup buttons visible

- ✅ **TC-UI-004**: Login form displays correctly
  - Visit `/login`
  - Expected: Email field, password field, submit button visible

### Automated Selenium Testing

#### Step 1: Install Dependencies
```bash
cd "C:\Users\rishi\OneDrive\Desktop\FixitNow\testing\selenium"
npm install
```

#### Step 2: Run Individual Test Suites

**Authentication Tests:**
```bash
npm run test-auth
```

**UI Tests:**
```bash
npm run test-ui  
```

**Regression Tests:**
```bash
npm run test-regression
```

#### Step 3: Run All Tests
```bash
npm test
```

#### Step 4: Generate Test Report
```bash
node test-runner.js
```

### Demo Video Creation

#### Recording Setup
1. **Use Windows Game Bar**: Press `Win + G` to open
2. **Use OBS Studio**: Download free from obsproject.com
3. **Use ShareX**: Download free screen recorder

#### Demo Script (3-5 minutes)
1. **Introduction** (30 sec)
   - "This is FixItNow, a service booking platform"
   - Show application running at localhost:3000

2. **Feature Demonstration** (2 min)
   - Show home page with services
   - Demonstrate user registration process
   - Show login functionality
   - Navigate to user dashboard
   - Show basic booking flow if available

3. **Testing Execution** (1-2 min)
   - Open terminal, show test execution
   - Run `npm run test-auth`
   - Show test results and screenshots
   - Display test report

4. **Conclusion** (30 sec)
   - Summarize features tested
   - Show test coverage and results

### Test Results Documentation

#### Test Execution Results Table
| Test Case ID | Description | Status | Result |
|--------------|-------------|--------|--------|
| TC-AUTH-001 | Valid Registration | ⏳ Pending | To be filled |
| TC-AUTH-002 | Invalid Email | ⏳ Pending | To be filled |
| TC-AUTH-004 | Valid Login | ⏳ Pending | To be filled |
| TC-UI-001 | Home Page Display | ⏳ Pending | To be filled |
| TC-UI-004 | Login Form Display | ⏳ Pending | To be filled |

#### Regression Test Results
After any code changes, re-run all tests and update results:
- Authentication flow: ⏳ Pending
- UI functionality: ⏳ Pending  
- Navigation: ⏳ Pending
- Form validation: ⏳ Pending

### Troubleshooting

#### Common Issues:
1. **Server not running**: Ensure MongoDB is running and server started
2. **Chrome not found**: Install Chrome browser or update path
3. **Port conflicts**: Change port in server.js if 3000 is occupied
4. **Test timeouts**: Increase timeout in test files if needed

#### Quick Fixes:
```bash
# Kill any process on port 3000
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Restart server
cd "C:\Users\rishi\OneDrive\Desktop\FixitNow"
node server.js
```

## 📊 Final Deliverables

1. ✅ **Test Cases Document**: `/testing/test-cases.md`
2. ✅ **Selenium UI Tests**: `/testing/selenium/test/`
3. ✅ **Regression Tests**: `/testing/selenium/test/regression.test.js`
4. ✅ **Test Execution Scripts**: `/testing/selenium/package.json`
5. ⏳ **Demo Video**: Record using above instructions
6. ✅ **SRS Documentation**: `/testing/SRS-Testing-Documentation.md`

### Week-XI Milestone Completion Checklist
- ✅ System validation test cases written
- ✅ UI testing using Selenium implemented  
- ✅ Regression testing framework created
- ✅ Test cases updated in SRS
- ⏳ Demo video creation (in progress)

---
**Note**: Execute tests in the order shown above for best results. Screenshots will be automatically saved during Selenium test execution.