const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

class TestConfig {
    constructor() {
        this.baseUrl = 'http://localhost:3000';
        this.timeout = 10000;
        this.implicitWait = 5000;
    }

    async createDriver() {
        const options = new chrome.Options();
        // Uncomment the following line to run tests in headless mode
        // options.addArguments('--headless');
        options.addArguments('--no-sandbox');
        options.addArguments('--disable-dev-shm-usage');
        options.addArguments('--window-size=1920,1080');

        const driver = await new Builder()
            .forBrowser('chrome')
            .setChromeOptions(options)
            .build();

        await driver.manage().setTimeouts({ implicit: this.implicitWait });
        return driver;
    }

    async waitForElement(driver, locator, timeout = this.timeout) {
        return await driver.wait(until.elementLocated(locator), timeout);
    }

    async waitForElementVisible(driver, locator, timeout = this.timeout) {
        const element = await this.waitForElement(driver, locator, timeout);
        await driver.wait(until.elementIsVisible(element), timeout);
        return element;
    }

    async waitForElementClickable(driver, locator, timeout = this.timeout) {
        const element = await this.waitForElement(driver, locator, timeout);
        await driver.wait(until.elementIsEnabled(element), timeout);
        return element;
    }

    async takeScreenshot(driver, filename) {
        const screenshot = await driver.takeScreenshot();
        const fs = require('fs');
        const path = require('path');
        
        const screenshotDir = path.join(__dirname, '..', 'screenshots');
        if (!fs.existsSync(screenshotDir)) {
            fs.mkdirSync(screenshotDir, { recursive: true });
        }
        
        const filePath = path.join(screenshotDir, `${filename}.png`);
        fs.writeFileSync(filePath, screenshot, 'base64');
        console.log(`Screenshot saved: ${filePath}`);
    }

    async login(driver, email, password) {
        await driver.get(`${this.baseUrl}/login`);
        
        const emailField = await this.waitForElementVisible(driver, By.name('email'));
        const passwordField = await this.waitForElementVisible(driver, By.name('password'));
        const loginButton = await this.waitForElementClickable(driver, By.css('button[type="submit"]'));

        await emailField.clear();
        await emailField.sendKeys(email);
        await passwordField.clear();
        await passwordField.sendKeys(password);
        await loginButton.click();

        // Wait for redirect after login
        await driver.sleep(2000);
    }

    async logout(driver) {
        try {
            const logoutButton = await this.waitForElementClickable(driver, By.css('[data-testid="logout"], .logout-btn, a[href*="logout"]'));
            await logoutButton.click();
            await driver.sleep(1000);
        } catch (error) {
            console.log('Logout button not found or already logged out');
        }
    }

    // Test data generators
    generateTestUser() {
        const timestamp = Date.now();
        return {
            firstName: 'Test',
            lastName: 'User',
            email: `testuser${timestamp}@example.com`,
            password: 'password123',
            phone: '1234567890',
            role: 'user'
        };
    }

    generateTestProvider() {
        const timestamp = Date.now();
        return {
            firstName: 'Test',
            lastName: 'Provider',
            email: `testprovider${timestamp}@example.com`,
            password: 'password123',
            phone: '1234567890',
            role: 'provider'
        };
    }
}

module.exports = TestConfig;