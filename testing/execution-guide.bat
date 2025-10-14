@echo off
echo ========================================
echo FixItNow Testing Execution Guide
echo ========================================
echo.

echo Step 1: Make sure your FixItNow application is running
echo Command: cd "C:\Users\rishi\OneDrive\Desktop\FixitNow"
echo Command: node server.js
echo Expected: Server running on port 3000, MongoDB Connected
echo.

echo Step 2: Install Selenium testing dependencies
echo Command: cd "C:\Users\rishi\OneDrive\Desktop\FixitNow\testing\selenium"
echo Command: npm install
echo Expected: Dependencies installed successfully
echo.

echo Step 3: Run Authentication Tests
echo Command: npm run test-auth
echo This will test user registration and login functionality
echo.

echo Step 4: Run UI Tests  
echo Command: npm run test-ui
echo This will test user interface elements and interactions
echo.

echo Step 5: Run Regression Tests
echo Command: npm run test-regression
echo This will re-run critical tests after any code changes
echo.

echo Step 6: Run All Tests Together
echo Command: npm test
echo This will run all test suites and generate a report
echo.

echo Step 7: Generate Test Report
echo Command: node test-runner.js
echo This will create an HTML report with results
echo.

echo ========================================
echo Demo Video Creation Steps:
echo ========================================
echo 1. Use OBS Studio or Windows Game Bar to record
echo 2. Show application running on localhost:3000
echo 3. Demonstrate user registration and login
echo 4. Show dashboard functionality
echo 5. Run test execution and show results
echo 6. Keep video 3-7 minutes, add narration
echo ========================================

pause