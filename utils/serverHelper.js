// utils/serverHelper.js
// A minimal Express server that simulates an A/B testing backend, similar in
// spirit to how a CRO/experimentation platform assigns a visitor to a variant,
// persists that assignment for the session, and records a conversion event.
//
// This lets the A/B validation suite run fully locally and deterministically,
// without depending on any external experimentation service.

const path = require('path');
const fs = require('fs');
const express = require('express');
const cookieParser = require('cookie-parser');

const VARIANT_COOKIE = 'ab_variant';
const conversions = []; // in-memory event log the tests can inspect

function createServer() {
  const app = express();
  app.use(cookieParser());
  app.use(express.json());

  app.get('/', (req, res) => {
    let variant = req.cookies[VARIANT_COOKIE];

    // Assign a variant once per visitor, then keep serving the same one.
    if (variant !== 'A' && variant !== 'B') {
      variant = Math.random() < 0.5 ? 'A' : 'B';
      res.cookie(VARIANT_COOKIE, variant, { httpOnly: false });
    }

    const fileName = variant === 'A' ? 'variant-a.html' : 'variant-b.html';
    const filePath = path.join(__dirname, '..', 'tests', 'ab-testing', 'fixtures', fileName);
    const html = fs.readFileSync(filePath, 'utf-8').replace('{{VARIANT}}', variant);

    res.set('Content-Type', 'text/html');
    res.send(html);
  });

  app.post('/track', (req, res) => {
    const { event, variant, page } = req.body;
    if (!event || !variant) {
      return res.status(400).json({ error: 'event and variant are required' });
    }
    conversions.push({ event, variant, page, timestamp: Date.now() });
    res.status(200).json({ status: 'recorded' });
  });

  // Test-only helper endpoint to inspect what was tracked.
  app.get('/__conversions', (req, res) => {
    res.json(conversions);
  });

  app.post('/__reset', (req, res) => {
    conversions.length = 0;
    res.status(200).json({ status: 'reset' });
  });

  return app;
}

function startServer(port = 0) {
  const app = createServer();
  return new Promise((resolve, reject) => {
    const server = app.listen(port, () => resolve(server));
    server.on('error', reject);
  });
}

module.exports = { startServer, VARIANT_COOKIE };
