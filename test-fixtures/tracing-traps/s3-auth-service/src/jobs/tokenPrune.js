const db = require('../db');
const logger = require('../logger');

async function pruneRevokedTokens() {
  const { rowCount } = await db.query(
    "DELETE FROM refresh_tokens WHERE revoked_at IS NOT NULL AND revoked_at < now() - interval '7 days'"
  );
  logger.info(`token prune: removed ${rowCount} rows`);
  return rowCount;
}

module.exports = { pruneRevokedTokens };
