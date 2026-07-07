const db = require('../db');
const logger = require('../logger');

async function deactivateUser(req, res) {
  const { rowCount } = await db.query('UPDATE users SET active = false WHERE id = $1', [
    req.params.id,
  ]);
  if (!rowCount) return res.status(404).json({ error: 'not found' });
  logger.info(`user deactivated: ${req.params.id}`);
  res.status(204).end();
}

async function exportUsers(req, res) {
  const { rows } = await db.query('SELECT id, email, name, active FROM users ORDER BY id');
  res.json(rows);
}

module.exports = { deactivateUser, exportUsers };
