const db = require('../db');
const logger = require('../logger');

async function createUser(req, res) {
  const { email, name } = req.body;
  const { rows } = await db.query(
    'INSERT INTO users (email, name) VALUES ($1, $2) RETURNING id, email, name',
    [email, name]
  );
  logger.info(`user created: ${rows[0].id}`);
  res.status(201).json(rows[0]);
}

async function getUser(req, res) {
  const { rows } = await db.query('SELECT id, email, name FROM users WHERE id = $1', [
    req.params.id,
  ]);
  if (!rows.length) return res.status(404).json({ error: 'not found' });
  res.json(rows[0]);
}

async function listUsers(req, res) {
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const { rows } = await db.query('SELECT id, email, name FROM users ORDER BY id LIMIT $1', [
    limit,
  ]);
  res.json(rows);
}

module.exports = { createUser, getUser, listUsers };
