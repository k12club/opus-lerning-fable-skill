const db = require('../db');
const logger = require('../logger');

// Hourly: purge expired sessions so the table stays small.
async function deleteExpiredSessions() {
  const { rowCount } = await db.query('DELETE FROM sessions WHERE expires_at < now()');
  logger.info(`session cleanup: removed ${rowCount} rows`);
  return rowCount;
}

module.exports = { deleteExpiredSessions };
