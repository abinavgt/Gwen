// tests/e2e/cart.spec.js
// Covers add-to-cart, cart badge accuracy, item removal, and sort correctness —
// the kind of "silent data bugs" that slip past casual manual testing.

const { test, expect } = require('@playwright/test');
const { LoginPage } = require('../../pages/LoginPage');
const { InventoryPage } = require('../../pages/InventoryPage');
const { CartPage } = require('../../pages/CartPage');
const { users } = require('../../utils/testData');

test.describe('Cart', () => {
  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(users.validUser.username, users.validUser.password);
  });

  test('adding items updates the cart badge count correctly', async ({ page }) => {
    const inventoryPage = new InventoryPage(page);
    await inventoryPage.addItemToCartByName('Sauce Labs Backpack');
    expect(await inventoryPage.getCartCount()).toBe(1);

    await inventoryPage.addItemToCartByName('Sauce Labs Bike Light');
    expect(await inventoryPage.getCartCount()).toBe(2);
  });

  test('removing an item from the cart page updates the count', async ({ page }) => {
    const inventoryPage = new InventoryPage(page);
    await inventoryPage.addItemToCartByName('Sauce Labs Backpack');
    await inventoryPage.addItemToCartByName('Sauce Labs Bike Light');
    await inventoryPage.goToCart();

    const cartPage = new CartPage(page);
    expect(await cartPage.getItemCount()).toBe(2);
    await cartPage.removeItemByName('Sauce Labs Backpack');
    expect(await cartPage.getItemCount()).toBe(1);
  });

  test('price sort low-to-high is actually ascending', async ({ page }) => {
    const inventoryPage = new InventoryPage(page);
    await inventoryPage.sortBy('lohi');
    const prices = await inventoryPage.getAllPrices();
    const sorted = [...prices].sort((a, b) => a - b);
    expect(prices).toEqual(sorted);
  });

  test('name sort Z-to-A is actually descending', async ({ page }) => {
    const inventoryPage = new InventoryPage(page);
    await inventoryPage.sortBy('za');
    const names = await inventoryPage.getAllNames();
    const sorted = [...names].sort().reverse();
    expect(names).toEqual(sorted);
  });
});
