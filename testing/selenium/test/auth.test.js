const { expect } = require('chai');
const { By, until } = require('selenium-webdriver');
const TestConfig = require('../utils/testConfig');

describe('Authentication Tests', function() {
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

    describe('User Registration', function() {
        it('TC-AUTH-001: Should register user with valid data', async function() {
            const testUser = config.generateTestUser();
            
            await driver.get(`${config.baseUrl}/register`);
            await config.takeScreenshot(driver, 'register-page-loaded');

            // Fill registration form
            const firstNameField = await config.waitForElementVisible(driver, By.name('firstName'));
            const lastNameField = await config.waitForElementVisible(driver, By.name('lastName'));
            const emailField = await config.waitForElementVisible(driver, By.name('email'));
            const passwordField = await config.waitForElementVisible(driver, By.name('password'));
            const phoneField = await config.waitForElementVisible(driver, By.name('phone'));
            const registerButton = await config.waitForElementClickable(driver, By.css('button[type="submit"]'));

            await firstNameField.sendKeys(testUser.firstName);
            await lastNameField.sendKeys(testUser.lastName);
            await emailField.sendKeys(testUser.email);
            await passwordField.sendKeys(testUser.password);
            await phoneField.sendKeys(testUser.phone);

            await config.takeScreenshot(driver, 'register-form-filled');
            await registerButton.click();

            // Wait for redirect or success message
            await driver.sleep(3000);
            await config.takeScreenshot(driver, 'register-result');

            // Verify registration success (adjust based on your app's behavior)
            const currentUrl = await driver.getCurrentUrl();
            expect(currentUrl).to.not.equal(`${config.baseUrl}/register`);
        });

        it('TC-AUTH-002: Should fail registration with invalid email', async function() {
            await driver.get(`${config.baseUrl}/register`);

            const firstNameField = await config.waitForElementVisible(driver, By.name('firstName'));
            const lastNameField = await config.waitForElementVisible(driver, By.name('lastName'));
            const emailField = await config.waitForElementVisible(driver, By.name('email'));
            const passwordField = await config.waitForElementVisible(driver, By.name('password'));
            const phoneField = await config.waitForElementVisible(driver, By.name('phone'));
            const registerButton = await config.waitForElementClickable(driver, By.css('button[type="submit"]'));

            await firstNameField.sendKeys('Test');
            await lastNameField.sendKeys('User');
            await emailField.sendKeys('invalid-email'); // Invalid email
            await passwordField.sendKeys('password123');
            await phoneField.sendKeys('1234567890');

            await config.takeScreenshot(driver, 'register-invalid-email-filled');
            await registerButton.click();

            await driver.sleep(2000);
            await config.takeScreenshot(driver, 'register-invalid-email-result');

            // Verify error message is displayed
            try {
                const errorMessage = await driver.findElement(By.css('.error, .alert-danger, .text-danger'));
                const errorText = await errorMessage.getText();
                expect(errorText.toLowerCase()).to.include('email');
            } catch (error) {
                // If no specific error element, check that we're still on register page
                const currentUrl = await driver.getCurrentUrl();
                expect(currentUrl).to.include('register');
            }
        });

        it('TC-AUTH-003: Should fail registration with short password', async function() {
            await driver.get(`${config.baseUrl}/register`);

            const firstNameField = await config.waitForElementVisible(driver, By.name('firstName'));
            const lastNameField = await config.waitForElementVisible(driver, By.name('lastName'));
            const emailField = await config.waitForElementVisible(driver, By.name('email'));
            const passwordField = await config.waitForElementVisible(driver, By.name('password'));
            const phoneField = await config.waitForElementVisible(driver, By.name('phone'));
            const registerButton = await config.waitForElementClickable(driver, By.css('button[type="submit"]'));

            await firstNameField.sendKeys('Test');
            await lastNameField.sendKeys('User');
            await emailField.sendKeys('test@example.com');
            await passwordField.sendKeys('123'); // Short password
            await phoneField.sendKeys('1234567890');

            await config.takeScreenshot(driver, 'register-short-password-filled');
            await registerButton.click();

            await driver.sleep(2000);
            await config.takeScreenshot(driver, 'register-short-password-result');

            // Verify error message or that we're still on register page
            try {
                const errorMessage = await driver.findElement(By.css('.error, .alert-danger, .text-danger'));
                const errorText = await errorMessage.getText();
                expect(errorText.toLowerCase()).to.include('password');
            } catch (error) {
                const currentUrl = await driver.getCurrentUrl();
                expect(currentUrl).to.include('register');
            }
        });
    });

    describe('User Login', function() {
        it('TC-AUTH-004: Should login with valid credentials', async function() {
            // First register a user
            const testUser = config.generateTestUser();
            await driver.get(`${config.baseUrl}/register`);

            // Quick registration
            await config.waitForElementVisible(driver, By.name('firstName'));
            await driver.findElement(By.name('firstName')).sendKeys(testUser.firstName);
            await driver.findElement(By.name('lastName')).sendKeys(testUser.lastName);
            await driver.findElement(By.name('email')).sendKeys(testUser.email);
            await driver.findElement(By.name('password')).sendKeys(testUser.password);
            await driver.findElement(By.name('phone')).sendKeys(testUser.phone);
            await driver.findElement(By.css('button[type="submit"]')).click();
            await driver.sleep(2000);

            // Now test login
            await driver.get(`${config.baseUrl}/login`);
            await config.takeScreenshot(driver, 'login-page-loaded');

            const emailField = await config.waitForElementVisible(driver, By.name('email'));
            const passwordField = await config.waitForElementVisible(driver, By.name('password'));
            const loginButton = await config.waitForElementClickable(driver, By.css('button[type="submit"]'));

            await emailField.sendKeys(testUser.email);
            await passwordField.sendKeys(testUser.password);

            await config.takeScreenshot(driver, 'login-form-filled');
            await loginButton.click();

            await driver.sleep(3000);
            await config.takeScreenshot(driver, 'login-result');

            // Verify successful login (check for dashboard or redirect)
            const currentUrl = await driver.getCurrentUrl();
            expect(currentUrl).to.not.equal(`${config.baseUrl}/login`);
        });

        it('TC-AUTH-005: Should fail login with invalid credentials', async function() {
            await driver.get(`${config.baseUrl}/login`);

            const emailField = await config.waitForElementVisible(driver, By.name('email'));
            const passwordField = await config.waitForElementVisible(driver, By.name('password'));
            const loginButton = await config.waitForElementClickable(driver, By.css('button[type="submit"]'));

            await emailField.sendKeys('nonexistent@example.com');
            await passwordField.sendKeys('wrongpassword');

            await config.takeScreenshot(driver, 'login-invalid-credentials-filled');
            await loginButton.click();

            await driver.sleep(2000);
            await config.takeScreenshot(driver, 'login-invalid-credentials-result');

            // Verify error message or that we're still on login page
            try {
                const errorMessage = await driver.findElement(By.css('.error, .alert-danger, .text-danger'));
                const errorText = await errorMessage.getText();
                expect(errorText.toLowerCase()).to.include('invalid');
            } catch (error) {
                const currentUrl = await driver.getCurrentUrl();
                expect(currentUrl).to.include('login');
            }
        });
    });

    describe('Navigation Tests', function() {
        it('Should navigate to registration page from home', async function() {
            await driver.get(config.baseUrl);
            await config.takeScreenshot(driver, 'home-page-loaded');

            const signUpButton = await config.waitForElementClickable(driver, By.css('a[href="/register"], .btn:contains("Sign Up")'));
            await signUpButton.click();

            await driver.sleep(1000);
            const currentUrl = await driver.getCurrentUrl();
            expect(currentUrl).to.include('register');
            await config.takeScreenshot(driver, 'navigation-to-register');
        });

        it('Should navigate to login page from home', async function() {
            await driver.get(config.baseUrl);

            const loginButton = await config.waitForElementClickable(driver, By.css('a[href="/login"]'));
            await loginButton.click();

            await driver.sleep(1000);
            const currentUrl = await driver.getCurrentUrl();
            expect(currentUrl).to.include('login');
            await config.takeScreenshot(driver, 'navigation-to-login');
        });
    });
});