// tests/e2e/grocery.spec.js
// Playwright E2E UI test suite for the Sauce Labs-Style Grocery Application.

const { test, expect } = require('@playwright/test');
const { GroceryPage } = require('../../pages/GroceryPage');
const { startGroceryServer } = require('../../utils/groceryServerHelper');

let server;
let BASE_URL;

test.beforeAll(async () => {
  server = await startGroceryServer(0);
  const port = server.address().port;
  BASE_URL = `http://localhost:${port}`;
});

test.afterAll(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test.describe('Grocery App - Sauce Labs Style E2E Tests', () => {
  let groceryPage;

  test.beforeEach(async ({ page }) => {
    groceryPage = new GroceryPage(page);
    await groceryPage.goto(BASE_URL);
  });

  test('valid login lands user on the main store page', async () => {
    await groceryPage.login('standard_user', 'grocery123');
    await expect(groceryPage.loggedUserTag).toBeVisible();
    expect(await groceryPage.loggedUserTag.textContent()).toBe('standard_user');
    await expect(groceryPage.groceryCards).toHaveCount(12);
  });

  test('invalid login shows clear error feedback', async () => {
    await groceryPage.login('invalid_user', 'wrong_pass');
    await expect(groceryPage.errorMessage).toBeVisible();
    const errorText = await groceryPage.errorMessage.textContent();
    expect(errorText).toContain('do not match');
  });

  test('category filters display Snacks, Vegetables, and Fruits correctly', async () => {
    await groceryPage.login('standard_user', 'grocery123');

    await groceryPage.filterByCategory('snacks');
    await expect(groceryPage.groceryCards).toHaveCount(4);

    await groceryPage.filterByCategory('vegetables');
    await expect(groceryPage.groceryCards).toHaveCount(4);

    await groceryPage.filterByCategory('fruits');
    await expect(groceryPage.groceryCards).toHaveCount(4);
  });

  test('completing order shows "Thanks for shopping!" and clicking "Continue Shopping" returns to main store', async ({ page }) => {
    await groceryPage.login('standard_user', 'grocery123');

    await groceryPage.addItemToCartByName('Crispy Potato Chips');
    await groceryPage.addItemToCartByName('Fresh Organic Strawberries');
    await groceryPage.openCart();

    await expect(groceryPage.cartModal).toBeVisible();
    await groceryPage.proceedToCheckout();
    await groceryPage.fillCheckoutDetails('Alex Rivera', '100 Main Street');
    await groceryPage.submitOrder();

    const confirmation = await groceryPage.getConfirmationDetails();
    expect(confirmation.header).toContain('Thanks for shopping!');
    expect(confirmation.orderId).toMatch(/^GROC-\d+$/);

    // Click Continue Shopping -> returns to main page
    await groceryPage.continueShopping();
    await expect(groceryPage.cartModal).not.toBeVisible();
    await expect(groceryPage.groceryCards).toHaveCount(12);
  });
});
