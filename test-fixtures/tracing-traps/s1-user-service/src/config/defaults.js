module.exports = {
  port: 3000,
  db: { url: 'postgres://localhost:5432/users_dev', poolSize: 10 },
  validation: { enabled: false },
  rateLimit: { windowMs: 60 * 1000, max: 100 },
  logLevel: 'info',
};
