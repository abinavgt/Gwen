// scripts/file-bug-on-failure.js
//
// Reads the Playwright JSON report and automatically files a GitHub Issue
// for every failing test — turning "a test failed in CI" into a tracked,
// assignable bug instead of a build log nobody reads.
//
// Usage:
//   node scripts/file-bug-on-failure.js
//
// Required environment variables (see .env.example):
//   GITHUB_TOKEN        - a personal access token with `repo` scope
//   GITHUB_REPO_OWNER   - e.g. "your-username"
//   GITHUB_REPO_NAME    - e.g. "qa-automation-framework"
//
// Safe to run in CI: if there are no failures, it exits without creating
// anything. Duplicate-safe: it checks open issues for a matching title
// before creating a new one, so re-running the pipeline doesn't spam issues.

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Octokit } = require('@octokit/rest');

const RESULTS_PATH = path.join(__dirname, '..', 'test-results', 'results.json');

async function main() {
  if (!fs.existsSync(RESULTS_PATH)) {
    console.log(`No results file found at ${RESULTS_PATH}. Run tests first.`);
    return;
  }

  const { GITHUB_TOKEN, GITHUB_REPO_OWNER, GITHUB_REPO_NAME } = process.env;
  if (!GITHUB_TOKEN || !GITHUB_REPO_OWNER || !GITHUB_REPO_NAME) {
    console.log('GITHUB_TOKEN, GITHUB_REPO_OWNER, and GITHUB_REPO_NAME must be set. Skipping bug filing.');
    return;
  }

  const report = JSON.parse(fs.readFileSync(RESULTS_PATH, 'utf-8'));
  const failures = extractFailures(report);

  if (failures.length === 0) {
    console.log('No failing tests. Nothing to file.');
    return;
  }

  const octokit = new Octokit({ auth: GITHUB_TOKEN });

  const { data: openIssues } = await octokit.issues.listForRepo({
    owner: GITHUB_REPO_OWNER,
    repo: GITHUB_REPO_NAME,
    state: 'open',
    labels: 'automated-test-failure',
    per_page: 100,
  });
  const existingTitles = new Set(openIssues.map((issue) => issue.title));

  for (const failure of failures) {
    const title = `[Automated] Test failure: ${failure.title}`;
    if (existingTitles.has(title)) {
      console.log(`Skipping duplicate issue for: ${title}`);
      continue;
    }

    const body = buildIssueBody(failure);
    await octokit.issues.create({
      owner: GITHUB_REPO_OWNER,
      repo: GITHUB_REPO_NAME,
      title,
      body,
      labels: ['automated-test-failure', 'bug', 'needs-triage'],
    });
    console.log(`Filed issue: ${title}`);
  }
}

/**
 * Walks the Playwright JSON report tree and returns a flat list of failed tests.
 */
function extractFailures(report) {
  const failures = [];

  function walkSuite(suite, breadcrumb) {
    const currentPath = breadcrumb ? `${breadcrumb} > ${suite.title}` : suite.title;

    (suite.specs || []).forEach((spec) => {
      spec.tests.forEach((testResult) => {
        const lastResult = testResult.results[testResult.results.length - 1];
        if (lastResult && lastResult.status !== 'passed' && lastResult.status !== 'skipped') {
          failures.push({
            title: `${currentPath} > ${spec.title}`,
            file: spec.file,
            error: lastResult.error ? lastResult.error.message : 'No error message captured',
            duration: lastResult.duration,
            project: testResult.projectName,
          });
        }
      });
    });

    (suite.suites || []).forEach((child) => walkSuite(child, currentPath));
  }

  (report.suites || []).forEach((suite) => walkSuite(suite, ''));
  return failures;
}

function buildIssueBody(failure) {
  return [
    '**Automatically filed by the QA automation pipeline.**',
    '',
    `**Test:** ${failure.title}`,
    `**File:** \`${failure.file}\``,
    `**Browser project:** ${failure.project}`,
    `**Duration:** ${failure.duration}ms`,
    '',
    '**Error:**',
    '```',
    failure.error,
    '```',
    '',
    '_Please triage and re-run locally with `npx playwright test --debug` to reproduce._',
  ].join('\n');
}

main().catch((err) => {
  console.error('Failed to file bug reports:', err);
  process.exit(1);
});
