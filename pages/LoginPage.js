// pages/LoginPage.js
// Page Object for the SauceDemo login screen.
// Encapsulates locators + actions so tests never touch selectors directly.

class LoginPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.usernameInput = page.locator('#user-name');
    this.passwordInput = page.locator('#password');
    this.loginButton = page.locator('#login-button');
    this.errorMessage = page.locator('[data-test="error"]');
  }

  async goto() {
    await this.page.goto('/');
  }

  async login(username, password) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  async getErrorText() {
    return this.errorMessage.textContent();
  }

  async isLoginButtonVisible() {
    return this.loginButton.isVisible();
  }
}

module.exports = { LoginPage };
