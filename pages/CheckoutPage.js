// pages/CheckoutPage.js
// Page Object covering the two-step SauceDemo checkout flow
// (customer info -> order overview -> confirmation).

class CheckoutPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    // Step One: customer information
    this.firstNameInput = page.locator('[data-test="firstName"]');
    this.lastNameInput = page.locator('[data-test="lastName"]');
    this.postalCodeInput = page.locator('[data-test="postalCode"]');
    this.continueButton = page.locator('[data-test="continue"]');
    this.errorMessage = page.locator('[data-test="error"]');

    // Step Two: overview
    this.finishButton = page.locator('[data-test="finish"]');
    this.summaryTotalLabel = page.locator('.summary_total_label');
    this.summarySubtotalLabel = page.locator('.summary_subtotal_label');
    this.summaryTaxLabel = page.locator('.summary_tax_label');

    // Confirmation
    this.completeHeader = page.locator('.complete-header');
  }

  async fillCustomerInfo(firstName, lastName, postalCode) {
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    await this.postalCodeInput.fill(postalCode);
    await this.continueButton.click();
  }

  async getTotals() {
    const subtotalText = await this.summarySubtotalLabel.textContent();
    const taxText = await this.summaryTaxLabel.textContent();
    const totalText = await this.summaryTotalLabel.textContent();
    return {
      subtotal: parseFloat(subtotalText.replace('Item total: $', '')),
      tax: parseFloat(taxText.replace('Tax: $', '')),
      total: parseFloat(totalText.replace('Total: $', '')),
    };
  }

  async finishOrder() {
    await this.finishButton.click();
  }

  async getConfirmationText() {
    return this.completeHeader.textContent();
  }
}

module.exports = { CheckoutPage };
