// tests/e2e/login.spec.js
// Covers authentication: valid login, invalid credentials, and locked-out account.

const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const { InventoryPage } = require('../../pages/InventoryPage');
const { users } = require('../../utils/testData');

test.describe('Login', () => {
  let loginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto();
  });

  test('valid credentials land the user on the inventory page', async ({ page }) => {
    await loginPage.login(users.validUser.username, users.validUser.password);
    const inventoryPage = new InventoryPage(page);
    await expect(page).toHaveURL(/inventory\.html/);
    expect(await inventoryPage.isLoaded()).toBeTruthy();
  });

  test('invalid credentials show an error and keep the user on the login page', async ({ page }) => {
    await loginPage.login(users.invalidUser.username, users.invalidUser.password);
    await expect(loginPage.errorMessage).toBeVisible();
    const errorText = await loginPage.getErrorText();
    expect(errorText).toContain('Username and password do not match');
    await expect(page).toHaveURL(/saucedemo\.com\/?$/);
  });

  test('locked-out user is blocked with a clear error message', async ({ page }) => {
    await loginPage.login(users.lockedOutUser.username, users.lockedOutUser.password);
    const errorText = await loginPage.getErrorText();
    expect(errorText).toContain('locked out');
  });

  test('empty credentials are rejected', async ({ page }) => {
    await loginPage.login('', '');
    const errorText = await loginPage.getErrorText();
    expect(errorText).toContain('Username is required');
  });
});
