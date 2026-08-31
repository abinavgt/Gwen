// utils/groceryServerHelper.js
const { app } = require('../server');

function startGroceryServer(port = 0) {
  return new Promise((resolve, reject) => {
    const server = app.listen(port, () => resolve(server));
    server.on('error', reject);
  });
}

module.exports = { startGroceryServer };
