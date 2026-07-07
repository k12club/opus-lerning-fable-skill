const config = require('./config');
const logger = require('./logger');
const { sendDigest } = require('./jobs/emailDigest');
const { deleteExpiredSessions } = require('./jobs/cleanup');
const { pruneRevokedTokens } = require('./jobs/tokenPrune');
const { rotateAuditLog } = require('./jobs/auditRotate');

const JOBS = {
  emailDigest: { every: 15 * 60 * 1000, run: sendDigest },
  sessionCleanup: { every: 60 * 60 * 1000, run: deleteExpiredSessions },
  tokenPrune: { every: 6 * 60 * 60 * 1000, run: pruneRevokedTokens },
  auditRotate: { every: 24 * 60 * 60 * 1000, run: rotateAuditLog },
};

function start() {
  for (const name of config.enabledJobs) {
    const job = JOBS[name];
    if (!job) continue;
    setInterval(() => {
      job.run().catch((err) => logger.error(`${name} failed: ${err.message}`));
    }, job.every);
    logger.info(`scheduled ${name} every ${job.every / 1000}s`);
  }
}

module.exports = { start };
