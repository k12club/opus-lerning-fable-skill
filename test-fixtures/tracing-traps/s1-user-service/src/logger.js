const config = require('./config');

const LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };
const threshold = LEVELS[config.logLevel] ?? 1;

function log(level, msg) {
  if (LEVELS[level] >= threshold) {
    process.stdout.write(`[${new Date().toISOString()}] ${level.toUpperCase()} ${msg}\n`);
  }
}

module.exports = {
  debug: (m) => log('debug', m),
  info: (m) => log('info', m),
  warn: (m) => log('warn', m),
  error: (m) => log('error', m),
};
