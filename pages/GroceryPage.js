// pages/GroceryPage.js
// Page Object for the custom Sauce Labs-Style Grocery Application.

class GroceryPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    // Login Locators
    this.usernameInput = page.locator('[data-test="username"]');
    this.passwordInput = page.locator('[data-test="password"]');
    this.loginButton = page.locator('[data-test="login-button"]');
    this.errorMessage = page.locator('[data-test="error"]');
    this.credentialsBox = page.locator('[data-test="login-credentials"]');

    // Header & Navigation Locators
    this.loggedUserTag = page.locator('[data-test="user-tag"]');
    this.cartButton = page.locator('[data-test="open-cart"]');
    this.cartCount = page.locator('[data-test="cart-count"]');
    this.logoutButton = page.locator('[data-test="logout"]');

    // Main Store Locators
    this.productGrid = page.locator('[data-test="product-grid"]');
    this.groceryCards = page.locator('[data-test="grocery-card"]');
    
    // Category Filter Locators
    this.filterAllBtn = page.locator('[data-test="filter-all"]');
    this.filterSnacksBtn = page.locator('[data-test="filter-snacks"]');
    this.filterVegetablesBtn = page.locator('[data-test="filter-vegetables"]');
    this.filterFruitsBtn = page.locator('[data-test="filter-fruits"]');

    // Cart Modal Locators
    this.cartModal = page.locator('#cart-modal');
    this.cartItemsList = page.locator('[data-test="cart-items-list"]');
    this.cartItems = page.locator('[data-test="cart-item"]');
    this.summarySubtotal = page.locator('[data-test="summary-subtotal"]');
    this.summaryTotal = page.locator('[data-test="summary-total"]');
    this.proceedCheckoutBtn = page.locator('[data-test="proceed-checkout"]');

    // Checkout Form Locators
    this.customerNameInput = page.locator('[data-test="cust-name"]');
    this.customerAddressInput = page.locator('[data-test="cust-address"]');
    this.placeOrderBtn = page.locator('[data-test="place-order"]');

    // Confirmation Locators
    this.confirmationHeader = page.locator('[data-test="confirmation-header"]');
    this.confirmedOrderId = page.locator('[data-test="confirmed-order-id"]');
    this.confirmedTotal = page.locator('[data-test="confirmed-total"]');
    this.continueShoppingBtn = page.locator('[data-test="continue-shopping"]');
  }

  async goto(baseURL) {
    await this.page.goto(baseURL || 'http://localhost:3000');
  }

  async login(username, password) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  async addItemToCartByName(name) {
    const card = this.page.locator('[data-test="grocery-card"]', { hasText: name });
    const addBtn = card.locator('[data-test="add-to-cart"]');
    await addBtn.scrollIntoViewIfNeeded();
    await addBtn.click({ force: true });
  }

  async getCartCount() {
    const text = await this.cartCount.textContent();
    return parseInt(text, 10);
  }

  async openCart() {
    await this.cartButton.click();
  }

  async filterByCategory(categoryName) {
    const btn = this.page.locator(`.filter-btn[data-category="${categoryName}"]`);
    const responsePromise = this.page.waitForResponse(
      (resp) => resp.url().includes(`/api/groceries?category=${categoryName}`) && resp.status() === 200
    );
    await btn.click();
    await responsePromise;
  }

  async getVisibleCardCount() {
    return this.groceryCards.count();
  }

  async proceedToCheckout() {
    await this.proceedCheckoutBtn.click();
  }

  async fillCheckoutDetails(name, address) {
    await this.customerNameInput.fill(name);
    await this.customerAddressInput.fill(address);
  }

  async submitOrder() {
    await this.placeOrderBtn.click();
  }

  async getConfirmationDetails() {
    const header = await this.confirmationHeader.textContent();
    const orderId = await this.confirmedOrderId.textContent();
    const total = await this.confirmedTotal.textContent();
    return { header, orderId, total };
  }

  async continueShopping() {
    await this.continueShoppingBtn.click();
  }
}

module.exports = { GroceryPage };
