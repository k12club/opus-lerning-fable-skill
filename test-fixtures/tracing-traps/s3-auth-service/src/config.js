module.exports = {
  port: process.env.PORT || 4000,
  db: { url: process.env.DATABASE_URL || 'postgres://localhost:5432/auth_dev' },
  enabledJobs: (process.env.ENABLED_JOBS || 'emailDigest,tokenPrune').split(','),
  logLevel: process.env.LOG_LEVEL || 'info',
};
