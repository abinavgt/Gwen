// pages/CartPage.js
// Page Object for the shopping cart screen.

class CartPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.cartItems = page.locator('.cart_item');
    this.checkoutButton = page.locator('[data-test="checkout"]');
    this.continueShoppingButton = page.locator('[data-test="continue-shopping"]');
    this.removeButtons = page.locator('button', { hasText: 'Remove' });
  }

  async getItemCount() {
    return this.cartItems.count();
  }

  async removeItemByName(name) {
    const item = this.page.locator('.cart_item', { hasText: name });
    await item.locator('button', { hasText: 'Remove' }).click();
  }

  async proceedToCheckout() {
    await this.checkoutButton.click();
  }
}

module.exports = { CartPage };
