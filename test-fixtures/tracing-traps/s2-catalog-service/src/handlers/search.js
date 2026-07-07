const db = require('../db');
const { clampLimit } = require('../utils/pagination');

async function search(req, res) {
  const q = (req.query.q || '').trim();
  if (!q) return res.status(400).json({ error: 'q required' });
  const limit = clampLimit(req.query.limit);
  const { rows } = await db.query(
    "SELECT id, sku, name, price_cents FROM products WHERE name ILIKE '%' || $1 || '%' ORDER BY name LIMIT $2",
    [q, limit]
  );
  res.json(rows);
}

module.exports = { search };
