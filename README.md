# QA Automation Framework

An end-to-end quality automation project built for a real QA workflow, not just a script that clicks buttons. It combines **UI regression testing**, **API testing**, and an **A/B-testing validation suite** (the kind of check a CRO/experimentation platform relies on), wired into **CI/CD** with **automatic bug filing** on failure.

Built with [Playwright](https://playwright.dev/) + Node.js, using the Page Object Model.

## Why this project

Most "QA portfolio projects" stop at "Selenium script logs into a demo site." This one goes a step further and mirrors what a QA team actually does end to end:

| Real-world QA problem | What this project does about it |
|---|---|
| Manual regression testing before every release is slow and error-prone | Full automated regression suite (login, cart, checkout, sorting) runs in minutes across 4 browser/device profiles |
| APIs break silently without anyone noticing | Dedicated API suite checks schema, status codes, error handling, and response-time budgets |
| A/B tests can silently mis-assign visitors or fail to track conversions — a critical class of bug for a CRO product | A purpose-built local experimentation server + test suite validates variant assignment, sticky sessions, conversion tracking, and split fairness |
| Failed tests in CI logs get ignored | Failures are automatically turned into GitHub Issues, deduplicated so re-runs don't spam the tracker |
| "It works on my machine" | Runs identically in GitHub Actions on every push, PR, and nightly schedule |

## Architecture

![QA Automation Framework Architecture](assets/architecture.png)

### Tested Target Applications

<div align="center">
  <img src="assets/saucedemo-ui.png" width="48%" alt="SauceDemo E2E Target" />
  <img src="assets/fakestore-api.png" width="48%" alt="FakeStore API Target" />
</div>
<p align="center">
  <sub><b>Left:</b> Swag Labs / SauceDemo (E2E UI Regression Target) &nbsp;|&nbsp; <b>Right:</b> FakeStore API (REST API Testing Target)</sub>
</p>

**Layers, bottom to top of the stack:**
- **Page Objects** (`pages/`) — one class per screen, isolating locators from test logic so a UI change means editing one file, not fifty tests.
- **Test suites** (`tests/`) — three independent suites: `e2e/`, `api/`, `ab-testing/`.
- **A/B test harness** (`utils/serverHelper.js` + `tests/ab-testing/fixtures/`) — a tiny Express server that simulates a real experimentation backend: assigns a visitor to variant A or B, sets a sticky cookie, serves the matching landing page, and records conversion events — all runnable locally with zero external dependencies.
- **CI/CD** (`.github/workflows/ci.yml`) — runs every suite on push, PR, and a nightly cron; uploads the HTML report as a build artifact.
- **Bug filing** (`scripts/file-bug-on-failure.js`) — parses the Playwright JSON report and files a labeled GitHub Issue per failing test, skipping duplicates already open.

## Project structure

```
qa-automation-framework/
├── .github/workflows/ci.yml     # CI pipeline definition
├── assets/                      # Architecture diagram & QA target screenshots
├── pages/                       # Page Object Model classes
│   ├── LoginPage.js
│   ├── InventoryPage.js
│   ├── CartPage.js
│   └── CheckoutPage.js
├── tests/
│   ├── e2e/                     # UI regression tests (SauceDemo)
│   │   ├── login.spec.js
│   │   ├── cart.spec.js
│   │   └── checkout.spec.js
│   ├── api/                     # API contract/schema tests (FakeStore API)
│   │   └── products-api.spec.js
│   └── ab-testing/              # A/B experimentation validation
│       ├── ab-test-validation.spec.js
│       └── fixtures/
│           ├── variant-a.html
│           └── variant-b.html
├── utils/
│   ├── testData.js              # loads test-data/users.json
│   └── serverHelper.js          # local Express server simulating an A/B backend
├── test-data/users.json         # data-driven credentials & checkout info
├── scripts/file-bug-on-failure.js  # reads results.json, files GitHub issues
├── playwright.config.js
├── package.json
├── .env.example
└── .gitignore
```

## Prerequisites

- [Node.js](https://nodejs.org/) 18 or later (Node 20 recommended)
- npm (comes with Node)
- Git

Check your versions:

```bash
node -v
npm -v
```

## Setup

1. **Clone or download the project**, then move into it:

   ```bash
   cd qa-automation-framework
   ```

2. **Install dependencies**:

   ```bash
   npm install
   ```

3. **Install Playwright's browser binaries** (Chromium, Firefox, WebKit). This is a one-time step:

   ```bash
   npx playwright install
   ```

   On Linux you may need system dependencies too — Playwright will tell you the exact command if any are missing:

   ```bash
   npx playwright install --with-deps
   ```

4. **(Optional) Configure environment variables** — only needed if you want the auto bug-filing script to work, or if you want to point the E2E suite at a different base URL:

   ```bash
   cp .env.example .env
   ```

   Then edit `.env`:

   ```
   BASE_URL=https://www.saucedemo.com
   GITHUB_TOKEN=ghp_your_personal_access_token
   GITHUB_REPO_OWNER=your-github-username
   GITHUB_REPO_NAME=qa-automation-framework
   ```

   Generate a token at <https://github.com/settings/tokens> with `repo` scope. If you skip this, everything still works — the bug-filing script just logs a message and exits instead of creating issues.

## Running the tests

Run everything (E2E + API + A/B) across all configured browsers:

```bash
npm test
```

Run one suite at a time:

```bash
npm run test:e2e     # UI regression tests against SauceDemo
npm run test:api     # API contract tests against FakeStore API
npm run test:ab      # A/B testing validation (spins up a local server automatically)
```

Run with a visible browser window (useful while debugging):

```bash
npm run test:headed
```

Step through a test interactively:

```bash
npm run test:debug
```

View the last HTML report (screenshots, traces, videos for any failures):

```bash
npm run report
```

## How the A/B testing module works

This is the piece most directly relevant to a CRO/experimentation product:

1. `utils/serverHelper.js` starts a local Express server on `http://localhost:4500`.
2. On a visitor's first request to `/`, the server randomly assigns variant `A` or `B`, sets a cookie (`ab_variant`), and serves the matching HTML page from `tests/ab-testing/fixtures/`.
3. On repeat visits, the same cookie means the same visitor always sees the same variant (sticky assignment) — a common real-world A/B testing bug is when this breaks.
4. Each variant page fires a `POST /track` request when its "Buy Now" button is clicked, simulating a conversion event.
5. The test suite (`tests/ab-testing/ab-test-validation.spec.js`) checks:
   - a visitor always gets a valid variant,
   - the same visitor keeps the same variant across reloads,
   - different visitors (browser contexts) can be assigned independently,
   - clicking the CTA actually sends a network request with the correct variant tag,
   - no conversion is logged if nothing was clicked,
   - across many simulated visitors, the split stays roughly balanced (catching an assignment-bias bug).

No external experimentation service is required — it's fully self-contained so anyone can clone and run it.

## How automatic bug filing works

1. `playwright.config.js` writes a machine-readable report to `test-results/results.json` after every run.
2. `npm run file-bugs` (or the CI pipeline, automatically) parses that file, walks every suite, and collects failing tests.
3. For each failure, it checks open GitHub issues labeled `automated-test-failure` for a matching title, to avoid filing duplicates on repeated CI runs.
4. New failures are filed as GitHub Issues with the test name, file, browser project, duration, and error message, labeled `automated-test-failure`, `bug`, `needs-triage`.

Run it manually after any local test run:

```bash
npm test
npm run file-bugs
```

## Continuous Integration

`.github/workflows/ci.yml` runs on:
- every push to `main`
- every pull request into `main`
- a nightly schedule (2 AM UTC) to catch environment drift
- manual trigger via the Actions tab

Each run installs dependencies, installs browsers, runs all three suites, uploads the HTML report as a downloadable artifact, and files GitHub issues for any failures using the repository's built-in `GITHUB_TOKEN` (no extra secret setup needed in CI).

>>>>>>> 7e3d4ed (feat: complete QA automation framework with E2E, API, A/B testing & CI/CD workflows)
