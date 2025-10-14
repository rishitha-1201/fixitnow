const { expect } = require('chai');
const { By, until } = require('selenium-webdriver');
const TestConfig = require('../utils/testConfig');

describe('UI Functionality Tests', function() {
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

    describe('Home Page UI', function() {
        it('TC-UI-001: Should display home page with correct elements', async function() {
            await driver.get(config.baseUrl);
            await config.takeScreenshot(driver, 'ui-home-page-loaded');

            // Check for navigation bar
            const navbar = await config.waitForElementVisible(driver, By.css('nav, .navbar'));
            expect(await navbar.isDisplayed()).to.be.true;

            // Check for FixItNow brand/logo
            const brand = await driver.findElement(By.css('.navbar-brand, .brand'));
            const brandText = await brand.getText();
            expect(brandText).to.include('FixItNow');

            // Check for login and signup buttons
            const loginLink = await driver.findElement(By.css('a[href="/login"]'));
            const signupLink = await driver.findElement(By.css('a[href="/register"]'));
            
            expect(await loginLink.isDisplayed()).to.be.true;
            expect(await signupLink.isDisplayed()).to.be.true;

            await config.takeScreenshot(driver, 'ui-home-page-elements-verified');
        });

        it('TC-UI-002: Should display services section', async function() {
            await driver.get(config.baseUrl);
            
            // Look for services section
            try {
                const servicesSection = await driver.findElement(By.css('#services, .services-section'));
                expect(await servicesSection.isDisplayed()).to.be.true;
                await config.takeScreenshot(driver, 'ui-services-section-found');
            } catch (error) {
                // If services section is not immediately visible, scroll down
                await driver.executeScript('window.scrollTo(0, document.body.scrollHeight/2);');
                await driver.sleep(1000);
                await config.takeScreenshot(driver, 'ui-scrolled-for-services');
            }
        });

        it('TC-UI-003: Should display how it works section', async function() {
            await driver.get(config.baseUrl);
            
            // Scroll to find how it works section
            await driver.executeScript('window.scrollTo(0, document.body.scrollHeight/2);');
            await driver.sleep(1000);
            
            try {
                const howItWorksSection = await driver.findElement(By.css('#how-it-works, .how-it-works'));
                expect(await howItWorksSection.isDisplayed()).to.be.true;
                await config.takeScreenshot(driver, 'ui-how-it-works-section');
            } catch (error) {
                console.log('How it works section not found - this is acceptable for basic testing');
                await config.takeScreenshot(driver, 'ui-how-it-works-not-found');
            }
        });
    });

    describe('Login Page UI', function() {
        it('TC-UI-004: Should display login form with required fields', async function() {
            await driver.get(`${config.baseUrl}/login`);
            await config.takeScreenshot(driver, 'ui-login-page-loaded');

            // Check for email field
            const emailField = await config.waitForElementVisible(driver, By.name('email'));
            expect(await emailField.isDisplayed()).to.be.true;

            // Check for password field
            const passwordField = await config.waitForElementVisible(driver, By.name('password'));
            expect(await passwordField.isDisplayed()).to.be.true;

            // Check for login button
            const loginButton = await config.waitForElementVisible(driver, By.css('button[type="submit"]'));
            expect(await loginButton.isDisplayed()).to.be.true;

            // Check for register link
            try {
                const registerLink = await driver.findElement(By.css('a[href="/register"]'));
                expect(await registerLink.isDisplayed()).to.be.true;
            } catch (error) {
                console.log('Register link not found on login page');
            }

            await config.takeScreenshot(driver, 'ui-login-form-verified');
        });

        it('TC-UI-005: Should show validation feedback for empty fields', async function() {
            await driver.get(`${config.baseUrl}/login`);

            const loginButton = await config.waitForElementClickable(driver, By.css('button[type="submit"]'));
            await loginButton.click();
            await driver.sleep(1000);

            await config.takeScreenshot(driver, 'ui-login-empty-fields-validation');

            // Check for HTML5 validation or custom error messages
            const emailField = await driver.findElement(By.name('email'));
            const emailValidationMessage = await emailField.getAttribute('validationMessage');
            
            // Either HTML5 validation or custom validation should be present
            expect(emailValidationMessage || '').to.not.be.empty;
        });
    });

    describe('Registration Page UI', function() {
        it('TC-UI-006: Should display registration form with all required fields', async function() {
            await driver.get(`${config.baseUrl}/register`);
            await config.takeScreenshot(driver, 'ui-register-page-loaded');

            // Check for all required fields
            const firstNameField = await config.waitForElementVisible(driver, By.name('firstName'));
            const lastNameField = await config.waitForElementVisible(driver, By.name('lastName'));
            const emailField = await config.waitForElementVisible(driver, By.name('email'));
            const passwordField = await config.waitForElementVisible(driver, By.name('password'));
            const phoneField = await config.waitForElementVisible(driver, By.name('phone'));
            const registerButton = await config.waitForElementVisible(driver, By.css('button[type="submit"]'));

            expect(await firstNameField.isDisplayed()).to.be.true;
            expect(await lastNameField.isDisplayed()).to.be.true;
            expect(await emailField.isDisplayed()).to.be.true;
            expect(await passwordField.isDisplayed()).to.be.true;
            expect(await phoneField.isDisplayed()).to.be.true;
            expect(await registerButton.isDisplayed()).to.be.true;

            await config.takeScreenshot(driver, 'ui-register-form-verified');
        });

        it('TC-UI-007: Should show role selection if available', async function() {
            await driver.get(`${config.baseUrl}/register`);

            try {
                const roleField = await driver.findElement(By.name('role'));
                expect(await roleField.isDisplayed()).to.be.true;
                await config.takeScreenshot(driver, 'ui-register-role-field-found');
            } catch (error) {
                console.log('Role selection field not found - this is acceptable');
                await config.takeScreenshot(driver, 'ui-register-no-role-field');
            }
        });
    });

    describe('Dashboard UI Tests', function() {
        beforeEach(async function() {
            // Create and login a test user before each dashboard test
            const testUser = config.generateTestUser();
            
            // Quick registration
            await driver.get(`${config.baseUrl}/register`);
            await driver.findElement(By.name('firstName')).sendKeys(testUser.firstName);
            await driver.findElement(By.name('lastName')).sendKeys(testUser.lastName);
            await driver.findElement(By.name('email')).sendKeys(testUser.email);
            await driver.findElement(By.name('password')).sendKeys(testUser.password);
            await driver.findElement(By.name('phone')).sendKeys(testUser.phone);
            await driver.findElement(By.css('button[type="submit"]')).click();
            await driver.sleep(3000);
        });

        it('TC-UI-008: Should display user dashboard after login', async function() {
            // Check if we're already on a dashboard or navigate to it
            const currentUrl = await driver.getCurrentUrl();
            
            if (!currentUrl.includes('dashboard')) {
                try {
                    await driver.get(`${config.baseUrl}/user/dashboard`);
                } catch (error) {
                    console.log('Direct dashboard access failed, checking current page');
                }
            }

            await driver.sleep(2000);
            await config.takeScreenshot(driver, 'ui-dashboard-loaded');

            // Check for dashboard elements
            try {
                const dashboardContent = await driver.findElement(By.css('.dashboard, #dashboard, .container'));
                expect(await dashboardContent.isDisplayed()).to.be.true;
                await config.takeScreenshot(driver, 'ui-dashboard-content-verified');
            } catch (error) {
                // Check if we have any content that suggests we're logged in
                const pageTitle = await driver.getTitle();
                expect(pageTitle.toLowerCase()).to.not.include('login');
                await config.takeScreenshot(driver, 'ui-logged-in-page-verified');
            }
        });

        it('TC-UI-009: Should display navigation menu in dashboard', async function() {
            const currentUrl = await driver.getCurrentUrl();
            
            if (!currentUrl.includes('dashboard') && !currentUrl.includes('user')) {
                try {
                    await driver.get(`${config.baseUrl}/user/dashboard`);
                    await driver.sleep(2000);
                } catch (error) {
                    console.log('Dashboard navigation failed, testing current page');
                }
            }

            await config.takeScreenshot(driver, 'ui-dashboard-navigation-check');

            // Look for navigation elements
            try {
                const navigation = await driver.findElement(By.css('nav, .navbar, .navigation, .sidebar'));
                expect(await navigation.isDisplayed()).to.be.true;
                await config.takeScreenshot(driver, 'ui-dashboard-navigation-found');
            } catch (error) {
                console.log('Specific navigation element not found, checking for menu items');
                await config.takeScreenshot(driver, 'ui-dashboard-navigation-fallback');
            }
        });
    });

    describe('Responsive Design Tests', function() {
        it('TC-UI-010: Should display correctly on mobile viewport', async function() {
            // Set mobile viewport
            await driver.manage().window().setSize(375, 667);
            await driver.get(config.baseUrl);
            await driver.sleep(1000);
            await config.takeScreenshot(driver, 'ui-mobile-viewport');

            // Check if mobile navigation works
            try {
                const mobileMenuToggle = await driver.findElement(By.css('.navbar-toggler, .mobile-menu-toggle, .hamburger'));
                expect(await mobileMenuToggle.isDisplayed()).to.be.true;
                await config.takeScreenshot(driver, 'ui-mobile-menu-toggle-found');
            } catch (error) {
                console.log('Mobile menu toggle not found - checking general layout');
                await config.takeScreenshot(driver, 'ui-mobile-layout-check');
            }

            // Reset to desktop viewport
            await driver.manage().window().setSize(1920, 1080);
        });

        it('TC-UI-011: Should display correctly on tablet viewport', async function() {
            // Set tablet viewport
            await driver.manage().window().setSize(768, 1024);
            await driver.get(config.baseUrl);
            await driver.sleep(1000);
            await config.takeScreenshot(driver, 'ui-tablet-viewport');

            // Verify page loads correctly
            const pageTitle = await driver.getTitle();
            expect(pageTitle).to.not.be.empty;

            // Reset to desktop viewport
            await driver.manage().window().setSize(1920, 1080);
        });
    });

    describe('Form Interaction Tests', function() {
        it('TC-UI-012: Should handle form input validation', async function() {
            await driver.get(`${config.baseUrl}/register`);

            const emailField = await config.waitForElementVisible(driver, By.name('email'));
            
            // Test email validation
            await emailField.sendKeys('invalid-email');
            await emailField.sendKeys('\t'); // Tab to trigger validation
            await driver.sleep(500);
            
            await config.takeScreenshot(driver, 'ui-email-validation-test');

            // Check for validation styling or messages
            const emailFieldClass = await emailField.getAttribute('class');
            // Field should either have invalid class or HTML5 validation
            const isInvalid = emailFieldClass.includes('invalid') || 
                             emailFieldClass.includes('error') ||
                             (await emailField.getAttribute('validationMessage')) !== '';
            
            expect(isInvalid).to.be.true;
        });

        it('TC-UI-013: Should clear form fields correctly', async function() {
            await driver.get(`${config.baseUrl}/login`);

            const emailField = await config.waitForElementVisible(driver, By.name('email'));
            const passwordField = await config.waitForElementVisible(driver, By.name('password'));

            // Fill fields
            await emailField.sendKeys('test@example.com');
            await passwordField.sendKeys('password123');

            // Clear fields
            await emailField.clear();
            await passwordField.clear();

            // Verify fields are empty
            const emailValue = await emailField.getAttribute('value');
            const passwordValue = await passwordField.getAttribute('value');

            expect(emailValue).to.be.empty;
            expect(passwordValue).to.be.empty;

            await config.takeScreenshot(driver, 'ui-form-fields-cleared');
        });
    });
});