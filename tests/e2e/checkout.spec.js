// tests/e2e/checkout.spec.js
// Covers the full purchase funnel and validates that displayed totals are
// mathematically correct — a common source of real-world revenue bugs.

const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const { InventoryPage } = require('../../pages/InventoryPage');
const { CartPage } = require('../../pages/CartPage');
const { CheckoutPage } = require('../../pages/CheckoutPage');
const { users } = require('../../utils/testData');

test.describe('Checkout', () => {
  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(users.validUser.username, users.validUser.password);

    const inventoryPage = new InventoryPage(page);
    await inventoryPage.addItemToCartByName('Sauce Labs Backpack');
    await inventoryPage.addItemToCartByName('Sauce Labs Bike Light');
    await inventoryPage.goToCart();

    const cartPage = new CartPage(page);
    await cartPage.proceedToCheckout();
  });

  test('missing checkout fields block progress with a clear error', async ({ page }) => {
    const checkoutPage = new CheckoutPage(page);
    await checkoutPage.fillCustomerInfo('', '', '');
    const errorText = await checkoutPage.errorMessage.textContent();
    expect(errorText).toContain('First Name is required');
  });

  test('order total equals subtotal plus tax (no silent rounding bugs)', async ({ page }) => {
    const checkoutPage = new CheckoutPage(page);
    const { checkoutInfo } = users;
    await checkoutPage.fillCustomerInfo(
      checkoutInfo.firstName,
      checkoutInfo.lastName,
      checkoutInfo.postalCode
    );

    const totals = await checkoutPage.getTotals();
    const expectedTotal = Math.round((totals.subtotal + totals.tax) * 100) / 100;
    expect(totals.total).toBeCloseTo(expectedTotal, 2);
  });

  test('completing an order shows the confirmation screen', async ({ page }) => {
    const checkoutPage = new CheckoutPage(page);
    const { checkoutInfo } = users;
    await checkoutPage.fillCustomerInfo(
      checkoutInfo.firstName,
      checkoutInfo.lastName,
      checkoutInfo.postalCode
    );
    await checkoutPage.finishOrder();
    const confirmationText = await checkoutPage.getConfirmationText();
    expect(confirmationText).toContain('Thank you for your order');
  });
});
