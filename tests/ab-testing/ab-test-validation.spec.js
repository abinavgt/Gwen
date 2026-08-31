// tests/ab-testing/ab-test-validation.spec.js
//
// Validates the correctness of an A/B testing / experimentation setup —
// the class of bug that matters most for a CRO platform: wrong variant
// shown, sticky assignment breaking, or conversions not being tracked.
//
// Checks performed:
//   1. A visitor is assigned exactly one of the two variants.
//   2. The SAME visitor sees the SAME variant on a repeat visit (sticky assignment).
//   3. Clicking the CTA fires a conversion tracking event with the correct variant.
//   4. Over many simulated visitors, the split is roughly balanced (no assignment bias).

const { test, expect } = require('@playwright/test');
const { startServer } = require('../../utils/serverHelper');

let server;
let PORT;
let BASE;

test.beforeAll(async () => {
  server = await startServer(0);
  PORT = server.address().port;
  BASE = `http://localhost:${PORT}`;
});

test.afterAll(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test.beforeEach(async ({ request }) => {
  // Reset the in-memory conversion log between tests for isolation.
  await request.post(`${BASE}/__reset`);
});

test.describe('A/B Test Variant Assignment', () => {
  test('a fresh visitor is served a valid variant (A or B)', async ({ page }) => {
    await page.goto(BASE);
    const variant = await page.locator('body').getAttribute('data-variant');
    expect(['A', 'B']).toContain(variant);
  });

  test('assignment is sticky across repeat visits in the same session', async ({ page }) => {
    await page.goto(BASE);
    const firstVariant = await page.locator('body').getAttribute('data-variant');

    await page.reload();
    const secondVariant = await page.locator('body').getAttribute('data-variant');

    expect(secondVariant).toBe(firstVariant);
  });

  test('different browser contexts can receive independent assignments', async ({ browser }) => {
    const contextA = await browser.newContext();
    const contextB = await browser.newContext();
    const pageA = await contextA.newPage();
    const pageB = await contextB.newPage();

    await pageA.goto(BASE);
    await pageB.goto(BASE);

    const variantA = await pageA.locator('body').getAttribute('data-variant');
    const variantB = await pageB.locator('body').getAttribute('data-variant');

    // Both are valid independently; this test documents that contexts
    // (i.e. distinct visitors) are not forced into the same bucket.
    expect(['A', 'B']).toContain(variantA);
    expect(['A', 'B']).toContain(variantB);

    await contextA.close();
    await contextB.close();
  });
});

test.describe('A/B Test Conversion Tracking', () => {
  test('clicking the CTA fires a conversion event for the served variant', async ({ page, request }) => {
    await page.goto(BASE);
    const servedVariant = await page.locator('body').getAttribute('data-variant');

    // Intercept the network call itself to prove the client actually sent it,
    // not just that the backend log changed.
    const trackingRequestPromise = page.waitForRequest(
      (req) => req.url().endsWith('/track') && req.method() === 'POST'
    );
    await page.locator('#cta-button').click();
    const trackingRequest = await trackingRequestPromise;

    const payload = trackingRequest.postDataJSON();
    expect(payload.event).toBe('conversion');
    expect(payload.variant).toBe(servedVariant);

    // Cross-check against the backend's own record of the event.
    const conversionsResponse = await request.get(`${BASE}/__conversions`);
    const conversions = await conversionsResponse.json();
    expect(conversions.length).toBe(1);
    expect(conversions[0].variant).toBe(servedVariant);
  });

  test('no conversion is recorded if the CTA is never clicked', async ({ page, request }) => {
    await page.goto(BASE);
    const conversionsResponse = await request.get(`${BASE}/__conversions`);
    const conversions = await conversionsResponse.json();
    expect(conversions.length).toBe(0);
  });
});

test.describe('A/B Test Split Fairness', () => {
  test('variant distribution across many visitors is roughly balanced', async ({ browser }) => {
    test.setTimeout(60000);
    const sampleSize = 20;
    const counts = { A: 0, B: 0 };

    for (let i = 0; i < sampleSize; i += 1) {
      const context = await browser.newContext();
      const page = await context.newPage();
      await page.goto(BASE);
      await page.waitForSelector('body[data-variant]');
      const variant = await page.locator('body').getAttribute('data-variant');
      if (variant && counts[variant] !== undefined) {
        counts[variant] += 1;
      }
      await context.close();
    }

    // With a 50/50 split and 20 samples, flag anything wildly skewed
    // (e.g. an assignment bug that always serves variant A).
    expect(counts.A).toBeGreaterThan(sampleSize * 0.15);
    expect(counts.B).toBeGreaterThan(sampleSize * 0.15);
    expect(counts.A + counts.B).toBe(sampleSize);
  });
});
