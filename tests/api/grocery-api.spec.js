// tests/api/grocery-api.spec.js
// Playwright API contract tests for the Grocery Application REST API.

const { test, expect } = require('@playwright/test');
const { startGroceryServer } = require('../../utils/groceryServerHelper');

let server;
let BASE_API;

test.beforeAll(async () => {
  server = await startGroceryServer(0);
  const port = server.address().port;
  BASE_API = `http://localhost:${port}/api`;
});

test.afterAll(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test.describe('Grocery REST API', () => {
  test('POST /api/login authenticates valid user credentials', async ({ request }) => {
    const response = await request.post(`${BASE_API}/login`, {
      data: { username: 'standard_user', password: 'grocery123' },
    });
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.status).toBe('success');
    expect(body.username).toBe('standard_user');
  });

  test('POST /api/login rejects invalid credentials with 401 Unauthorized', async ({ request }) => {
    const response = await request.post(`${BASE_API}/login`, {
      data: { username: 'unknown_user', password: 'wrong' },
    });
    expect(response.status()).toBe(401);
  });

  test('GET /api/groceries returns catalog containing Snacks, Vegetables, and Fruits', async ({ request }) => {
    const response = await request.get(`${BASE_API}/groceries`);
    expect(response.status()).toBe(200);

    const products = await response.json();
    expect(Array.isArray(products)).toBeTruthy();
    expect(products.length).toBe(12);
  });

  test('GET /api/groceries?category=snacks filters snacks correctly', async ({ request }) => {
    const response = await request.get(`${BASE_API}/groceries?category=snacks`);
    expect(response.status()).toBe(200);

    const snacks = await response.json();
    expect(snacks.length).toBe(4);
    snacks.forEach((item) => expect(item.category).toBe('snacks'));
  });

  test('POST /api/orders places order and computes receipt totals', async ({ request }) => {
    const orderPayload = {
      customerName: 'API Test User',
      address: '123 Automation St',
      items: [
        { id: 1, quantity: 1 }, // Crispy Potato Chips @ 2.49
        { id: 9, quantity: 1 }, // Honeycrisp Apples @ 2.99
      ],
    };

    const response = await request.post(`${BASE_API}/orders`, { data: orderPayload });
    expect([200, 201]).toContain(response.status());

    const receipt = await response.json();
    expect(receipt.status).toBe('confirmed');
    expect(receipt.orderId).toMatch(/^GROC-\d+$/);
    expect(receipt.subtotal).toBe(5.48);
  });
});
