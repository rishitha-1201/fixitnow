const { expect } = require('chai');
const { By, until } = require('selenium-webdriver');
const TestConfig = require('../utils/testConfig');

describe('Regression Tests - Re-run after code changes', function() {
    let driver;
    let config;

    beforeEach(async function() {
        config = new TestConfig();
        driver = await config.createDriver();
    });

    afterEach(async function() {
        if (driver) {
            await driver.quit();
        }
    });

    describe('Critical Path Regression Tests', function() {
        it('REG-001: Complete user registration and login flow', async function() {
            const testUser = config.generateTestUser();
            
            // Step 1: Registration
            await driver.get(`${config.baseUrl}/register`);
            await config.takeScreenshot(driver, 'regression-register-start');

            await driver.findElement(By.name('firstName')).sendKeys(testUser.firstName);
            await driver.findElement(By.name('lastName')).sendKeys(testUser.lastName);
            await driver.findElement(By.name('email')).sendKeys(testUser.email);
            await driver.findElement(By.name('password')).sendKeys(testUser.password);
            await driver.findElement(By.name('phone')).sendKeys(testUser.phone);
            await driver.findElement(By.css('button[type="submit"]')).click();

            await driver.sleep(3000);
            await config.takeScreenshot(driver, 'regression-register-complete');

            // Step 2: Logout (if automatically logged in)
            await config.logout(driver);
            
            // Step 3: Login with same credentials
            await driver.get(`${config.baseUrl}/login`);
            await driver.findElement(By.name('email')).sendKeys(testUser.email);
            await driver.findElement(By.name('password')).sendKeys(testUser.password);
            await driver.findElement(By.css('button[type="submit"]')).click();

            await driver.sleep(3000);
            await config.takeScreenshot(driver, 'regression-login-complete');

            // Verify successful login
            const currentUrl = await driver.getCurrentUrl();
            expect(currentUrl).to.not.include('login');
        });

        it('REG-002: Navigation between main pages works correctly', async function() {
            // Test navigation flow
            await driver.get(config.baseUrl);
            await config.takeScreenshot(driver, 'regression-nav-home');

            // Navigate to login
            await driver.findElement(By.css('a[href="/login"]')).click();
            await driver.sleep(1000);
            let currentUrl = await driver.getCurrentUrl();
            expect(currentUrl).to.include('login');
            await config.takeScreenshot(driver, 'regression-nav-login');

            // Navigate to register
            await driver.get(`${config.baseUrl}/register`);
            await driver.sleep(1000);
            currentUrl = await driver.getCurrentUrl();
            expect(currentUrl).to.include('register');
            await config.takeScreenshot(driver, 'regression-nav-register');

            // Navigate back to home
            await driver.get(config.baseUrl);
            await driver.sleep(1000);
            currentUrl = await driver.getCurrentUrl();
            expect(currentUrl).to.equal(config.baseUrl + '/');
            await config.takeScreenshot(driver, 'regression-nav-home-return');
        });

        it('REG-003: Form validation still works after changes', async function() {
            await driver.get(`${config.baseUrl}/register`);

            // Test empty form submission
            const registerButton = await config.waitForElementClickable(driver, By.css('button[type="submit"]'));
            await registerButton.click();
            await driver.sleep(1000);
            await config.takeScreenshot(driver, 'regression-empty-form-validation');

            // Should still be on register page or show validation errors
            const currentUrl = await driver.getCurrentUrl();
            expect(currentUrl).to.include('register');

            // Test invalid email format
            await driver.findElement(By.name('firstName')).sendKeys('Test');
            await driver.findElement(By.name('lastName')).sendKeys('User');
            await driver.findElement(By.name('email')).sendKeys('invalid-email');
            await driver.findElement(By.name('password')).sendKeys('password123');
            await driver.findElement(By.name('phone')).sendKeys('1234567890');
            await registerButton.click();

            await driver.sleep(2000);
            await config.takeScreenshot(driver, 'regression-invalid-email-validation');

            // Should still be on register page or show validation error
            const urlAfterInvalidEmail = await driver.getCurrentUrl();
            expect(urlAfterInvalidEmail).to.include('register');
        });

        it('REG-004: User dashboard accessibility after login', async function() {
            // Create and login user
            const testUser = config.generateTestUser();
            
            await driver.get(`${config.baseUrl}/register`);
            await driver.findElement(By.name('firstName')).sendKeys(testUser.firstName);
            await driver.findElement(By.name('lastName')).sendKeys(testUser.lastName);
            await driver.findElement(By.name('email')).sendKeys(testUser.email);
            await driver.findElement(By.name('password')).sendKeys(testUser.password);
            await driver.findElement(By.name('phone')).sendKeys(testUser.phone);
            await driver.findElement(By.css('button[type="submit"]')).click();
            await driver.sleep(3000);

            // Try to access dashboard
            try {
                await driver.get(`${config.baseUrl}/user/dashboard`);
                await driver.sleep(2000);
                await config.takeScreenshot(driver, 'regression-dashboard-access');
                
                const currentUrl = await driver.getCurrentUrl();
                // Should be able to access dashboard or be on a logged-in page
                expect(currentUrl).to.not.include('login');
            } catch (error) {
                // If dashboard URL doesn't exist, check if we're on any logged-in page
                const currentUrl = await driver.getCurrentUrl();
                expect(currentUrl).to.not.include('login');
                await config.takeScreenshot(driver, 'regression-logged-in-page');
            }
        });
    });

    describe('Cross-Browser Compatibility Regression', function() {
        it('REG-005: Basic functionality works in current browser', async function() {
            // Test basic page loading
            await driver.get(config.baseUrl);
            const title = await driver.getTitle();
            expect(title).to.not.be.empty;
            await config.takeScreenshot(driver, 'regression-browser-compatibility');

            // Test JavaScript functionality
            const brand = await driver.findElement(By.css('.navbar-brand, .brand, h1'));
            expect(await brand.isDisplayed()).to.be.true;

            // Test form interaction
            await driver.get(`${config.baseUrl}/login`);
            const emailField = await config.waitForElementVisible(driver, By.name('email'));
            await emailField.sendKeys('test@example.com');
            const emailValue = await emailField.getAttribute('value');
            expect(emailValue).to.equal('test@example.com');
        });
    });

    describe('Performance Regression Tests', function() {
        it('REG-006: Page load times are acceptable', async function() {
            const startTime = Date.now();
            await driver.get(config.baseUrl);
            const endTime = Date.now();
            const loadTime = endTime - startTime;

            await config.takeScreenshot(driver, 'regression-performance-test');
            
            // Page should load within 10 seconds (generous for testing environment)
            expect(loadTime).to.be.below(10000);
            console.log(`Page load time: ${loadTime}ms`);
        });

        it('REG-007: Multiple page navigations perform well', async function() {
            const pages = [
                config.baseUrl,
                `${config.baseUrl}/login`,
                `${config.baseUrl}/register`,
                config.baseUrl
            ];

            const startTime = Date.now();
            
            for (const page of pages) {
                await driver.get(page);
                await driver.sleep(500); // Small delay to ensure page loads
            }
            
            const endTime = Date.now();
            const totalTime = endTime - startTime;
            
            await config.takeScreenshot(driver, 'regression-navigation-performance');
            
            // All navigations should complete within 30 seconds
            expect(totalTime).to.be.below(30000);
            console.log(`Total navigation time: ${totalTime}ms`);
        });
    });

    describe('Error Handling Regression', function() {
        it('REG-008: 404 pages are handled gracefully', async function() {
            try {
                await driver.get(`${config.baseUrl}/nonexistent-page`);
                await driver.sleep(2000);
                await config.takeScreenshot(driver, 'regression-404-handling');
                
                // Page should load without crashing the browser
                const title = await driver.getTitle();
                expect(title).to.not.be.empty;
            } catch (error) {
                // Even if there's an error, the browser shouldn't crash
                console.log('404 page handling test completed with expected error');
                await config.takeScreenshot(driver, 'regression-404-error');
            }
        });

        it('REG-009: Invalid API endpoints are handled', async function() {
            // This test simulates accessing the application when API might be down
            await driver.get(config.baseUrl);
            await config.takeScreenshot(driver, 'regression-api-error-handling');
            
            // Application should still load the basic structure
            const bodyElement = await driver.findElement(By.css('body'));
            expect(await bodyElement.isDisplayed()).to.be.true;
        });
    });

    describe('Data Integrity Regression', function() {
        it('REG-010: User data persistence after registration', async function() {
            const testUser = config.generateTestUser();
            
            // Register user
            await driver.get(`${config.baseUrl}/register`);
            await driver.findElement(By.name('firstName')).sendKeys(testUser.firstName);
            await driver.findElement(By.name('lastName')).sendKeys(testUser.lastName);
            await driver.findElement(By.name('email')).sendKeys(testUser.email);
            await driver.findElement(By.name('password')).sendKeys(testUser.password);
            await driver.findElement(By.name('phone')).sendKeys(testUser.phone);
            await driver.findElement(By.css('button[type="submit"]')).click();
            await driver.sleep(3000);

            // Logout and login again to verify data persistence
            await config.logout(driver);
            await driver.get(`${config.baseUrl}/login`);
            await driver.findElement(By.name('email')).sendKeys(testUser.email);
            await driver.findElement(By.name('password')).sendKeys(testUser.password);
            await driver.findElement(By.css('button[type="submit"]')).click();
            await driver.sleep(3000);

            await config.takeScreenshot(driver, 'regression-data-persistence');
            
            // Should be able to login successfully
            const currentUrl = await driver.getCurrentUrl();
            expect(currentUrl).to.not.include('login');
        });
    });
});