// server.js
// Express Web Application for Sauce Labs-Style Grocery Store & REST API.

const path = require('path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Valid Login Credentials
const VALID_USERS = ['standard_user', 'premium_user', 'veggie_user'];
const VALID_PASSWORD = 'grocery123';

// Grocery Catalog (Categories: snacks, vegetables, fruits)
const GROCERIES = [
  // Snacks
  { id: 1, name: 'Crispy Potato Chips', category: 'snacks', price: 2.49, unit: '8 oz bag', image: '🍿' },
  { id: 2, name: 'Roasted Mixed Nuts', category: 'snacks', price: 4.99, unit: '10 oz jar', image: '🥜' },
  { id: 3, name: 'Dark Chocolate Bar', category: 'snacks', price: 3.29, unit: '3.5 oz bar', image: '🍫' },
  { id: 4, name: 'Crunchy Salted Pretzels', category: 'snacks', price: 1.99, unit: '12 oz bag', image: '🥨' },

  // Vegetables
  { id: 5, name: 'Vine-Ripened Tomatoes', category: 'vegetables', price: 2.49, unit: '1 lb', image: '🍅' },
  { id: 6, name: 'Crisp Organic Carrots', category: 'vegetables', price: 1.99, unit: '1 bag', image: '🥕' },
  { id: 7, name: 'Fresh Green Broccoli', category: 'vegetables', price: 2.89, unit: '1 head', image: '🥦' },
  { id: 8, name: 'Organic Baby Spinach', category: 'vegetables', price: 3.49, unit: '5 oz tub', image: '🥬' },

  // Fruits
  { id: 9, name: 'Honeycrisp Apples', category: 'fruits', price: 2.99, unit: '1 lb', image: '🍎' },
  { id: 10, name: 'Ripe Yellow Bananas', category: 'fruits', price: 1.49, unit: '1 bunch', image: '🍌' },
  { id: 11, name: 'Sweet Navel Oranges', category: 'fruits', price: 3.79, unit: '3 lb bag', image: '🍊' },
  { id: 12, name: 'Fresh Organic Strawberries', category: 'fruits', price: 4.49, unit: '1 lb pack', image: '🍓' },
];

let orderCounter = 1000;

// REST API Endpoints

// POST /api/login - Authentication
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  if (VALID_USERS.includes(username) && password === VALID_PASSWORD) {
    return res.json({ status: 'success', username });
  }

  return res.status(401).json({ error: 'Username and password do not match any user in this service' });
});

// GET /api/groceries - Catalog
app.get('/api/groceries', (req, res) => {
  const { category } = req.query;
  if (category && category !== 'all') {
    const filtered = GROCERIES.filter((g) => g.category === category.toLowerCase());
    return res.json(filtered);
  }
  res.json(GROCERIES);
});

// POST /api/orders - Checkout
app.post('/api/orders', (req, res) => {
  const { customerName, address, items } = req.body;

  if (!customerName || !address) {
    return res.status(400).json({ error: 'Customer name and delivery address are required.' });
  }

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Cart must contain at least one item.' });
  }

  let subtotal = 0;
  items.forEach((item) => {
    const product = GROCERIES.find((g) => g.id === item.id);
    if (product) {
      subtotal += product.price * (item.quantity || 1);
    }
  });

  subtotal = Math.round(subtotal * 100) / 100;
  const tax = Math.round(subtotal * 0.08 * 100) / 100;
  const deliveryFee = subtotal > 20 ? 0 : 3.99;
  const total = Math.round((subtotal + tax + deliveryFee) * 100) / 100;

  orderCounter += 1;
  const order = {
    orderId: `GROC-${orderCounter}`,
    status: 'confirmed',
    customerName,
    address,
    items,
    subtotal,
    tax,
    deliveryFee,
    total,
    timestamp: new Date().toISOString(),
  };

  res.status(201).json(order);
});

// Fallback to SPA index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Grocery Application running on http://localhost:${PORT}`);
  });
}

app.GROCERIES = GROCERIES;
app.VALID_USERS = VALID_USERS;
app.VALID_PASSWORD = VALID_PASSWORD;
app.app = app;

module.exports = app;
