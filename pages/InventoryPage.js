// pages/InventoryPage.js
// Page Object for the product listing / inventory screen.

class InventoryPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.inventoryItems = page.locator('.inventory_item');
    this.sortDropdown = page.locator('[data-test="product-sort-container"]');
    this.cartBadge = page.locator('.shopping_cart_badge');
    this.cartLink = page.locator('.shopping_cart_link');
    this.itemPrices = page.locator('.inventory_item_price');
    this.itemNames = page.locator('.inventory_item_name');
  }

  async isLoaded() {
    return this.inventoryItems.first().isVisible();
  }

  async addItemToCartByName(name) {
    const item = this.page.locator('.inventory_item', { hasText: name });
    await item.locator('button', { hasText: 'Add to cart' }).click();
  }

  async getCartCount() {
    const visible = await this.cartBadge.isVisible();
    return visible ? Number(await this.cartBadge.textContent()) : 0;
  }

  async sortBy(optionValue) {
    // optionValue examples: 'lohi', 'hilo', 'az', 'za'
    await this.sortDropdown.selectOption(optionValue);
  }

  async getAllPrices() {
    const texts = await this.itemPrices.allTextContents();
    return texts.map((t) => parseFloat(t.replace('$', '')));
  }

  async getAllNames() {
    return this.itemNames.allTextContents();
  }

  async goToCart() {
    await this.cartLink.click();
  }
}

module.exports = { InventoryPage };
