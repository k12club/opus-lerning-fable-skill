const db = require('../db');

async function listCategories(req, res) {
  const { rows } = await db.query('SELECT id, slug, name FROM categories ORDER BY name');
  res.json(rows);
}

module.exports = { listCategories };
