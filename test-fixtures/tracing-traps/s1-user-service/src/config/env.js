// Environment overrides. Only variables explicitly listed here are honored;
// anything unset falls through to defaults.js.
module.exports = {
  port: process.env.PORT ? Number(process.env.PORT) : undefined,
  db: process.env.DATABASE_URL ? { url: process.env.DATABASE_URL } : undefined,
  validation: process.env.STRICT_VALIDATION === '1' ? { enabled: true } : undefined,
  logLevel: process.env.LOG_LEVEL,
};
