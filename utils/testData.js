// utils/testData.js
// Centralized loader for static test data. Keeping data out of spec files
// makes tests data-driven and easy to extend without touching test logic.

const users = require('../test-data/users.json');

module.exports = { users };
