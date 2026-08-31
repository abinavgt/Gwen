// tests/api/products-api.spec.js
// API-level testing using Playwright's built-in request context.
// Target: https://fakestoreapi.com (public demo product API) — chosen so the
// suite is runnable by anyone without needing credentials or a private backend.
//
// This demonstrates the kind of contract/schema testing that catches bugs
// before they ever reach the UI layer.

const { test, expect } = require('@playwright/test');

const BASE_API = 'https://fakestoreapi.com';

test.describe('Products API', () => {
  test('GET /products returns a non-empty list with the expected schema', async ({ request }) => {
    const response = await request.get(`${BASE_API}/products`);
    expect(response.status()).toBe(200);

    const products = await response.json();
    expect(Array.isArray(products)).toBeTruthy();
    expect(products.length).toBeGreaterThan(0);

    for (const product of products) {
      expect(product).toHaveProperty('id');
      expect(product).toHaveProperty('title');
      expect(typeof product.price).toBe('number');
      expect(product.price).toBeGreaterThanOrEqual(0);
      expect(product).toHaveProperty('category');
    }
  });

  test('GET /products/:id returns a single matching product', async ({ request }) => {
    const response = await request.get(`${BASE_API}/products/1`);
    expect(response.status()).toBe(200);
    const product = await response.json();
    expect(product.id).toBe(1);
  });

  test('GET /products/:id with an invalid id fails gracefully', async ({ request }) => {
    const response = await request.get(`${BASE_API}/products/999999`);
    // A well-behaved API should not 500 on a not-found resource.
    expect(response.status()).not.toBe(500);
  });

  test('GET /products/categories returns known categories', async ({ request }) => {
    const response = await request.get(`${BASE_API}/products/categories`);
    expect(response.status()).toBe(200);
    const categories = await response.json();
    expect(categories.length).toBeGreaterThan(0);
  });

  test('response time for the product list stays within an acceptable budget', async ({ request }) => {
    const start = Date.now();
    const response = await request.get(`${BASE_API}/products`);
    const durationMs = Date.now() - start;

    expect(response.status()).toBe(200);
    // Performance budget: fail the build if the API regresses badly.
    expect(durationMs).toBeLessThan(3000);
  });

  test('POST /products creates a resource and echoes submitted fields', async ({ request }) => {
    const payload = {
      title: 'QA Automation Test Product',
      price: 19.99,
      description: 'Created by an automated API test',
      category: 'testing',
    };
    const response = await request.post(`${BASE_API}/products`, { data: payload });
    expect([200, 201]).toContain(response.status());
    const created = await response.json();
    expect(created.title).toBe(payload.title);
    expect(created.price).toBe(payload.price);
  });
});
