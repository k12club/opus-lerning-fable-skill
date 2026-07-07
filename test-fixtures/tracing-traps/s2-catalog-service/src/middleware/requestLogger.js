const logger = require('../logger');

function requestLogger() {
  return function (req, res, next) {
    const started = Date.now();
    res.on('finish', () => {
      logger.info(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - started}ms`);
    });
    next();
  };
}

module.exports = requestLogger;
