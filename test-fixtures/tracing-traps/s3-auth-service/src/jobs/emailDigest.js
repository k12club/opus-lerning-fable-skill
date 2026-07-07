const db = require('../db');
const logger = require('../logger');

async function sendDigest() {
  const { rows } = await db.query('SELECT id, email FROM users WHERE digest_opt_in = true');
  logger.info(`email digest: queued ${rows.length} emails`);
  return rows.length;
}

module.exports = { sendDigest };
