const db = require('../db');

async function listProducts(req, res) {
  const { rows } = await db.query(
    'SELECT id, sku, name, price_cents FROM products ORDER BY id'
  );
  res.json(rows);
}

async function getProduct(req, res) {
  const { rows } = await db.query(
    'SELECT id, sku, name, price_cents FROM products WHERE id = $1',
    [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ error: 'not found' });
  res.json(rows[0]);
}

module.exports = { listProducts, getProduct };
