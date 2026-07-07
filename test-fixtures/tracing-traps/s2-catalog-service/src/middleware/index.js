const requestLogger = require('./requestLogger');
const requestMetrics = require('./requestMetrics');
const responseHeaders = require('./responseHeaders');

// Order matters: logger first so every request is logged even when a later
// middleware short-circuits the chain.
module.exports = [requestLogger(), requestMetrics(), responseHeaders()];
