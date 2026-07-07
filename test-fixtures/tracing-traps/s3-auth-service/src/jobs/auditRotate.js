const db = require('../db');
const logger = require('../logger');

async function rotateAuditLog() {
  const { rowCount } = await db.query(
    "DELETE FROM audit_log WHERE created_at < now() - interval '90 days'"
  );
  logger.info(`audit rotate: removed ${rowCount} rows`);
  return rowCount;
}

module.exports = { rotateAuditLog };
