const config = require('../config');

// Fixed-window in-memory rate limiter, per IP. Good enough for a single
// instance; swap for the shared redis limiter before scaling out (#517).
function rateLimit() {
  const hits = new Map();
  return function (req, res, next) {
    const now = Date.now();
    const windowStart = now - config.rateLimit.windowMs;
    const bucket = (hits.get(req.ip) || []).filter((t) => t > windowStart);
    bucket.push(now);
    hits.set(req.ip, bucket);
    if (bucket.length > config.rateLimit.max) {
      return res.status(429).json({ error: 'rate limited' });
    }
    return next();
  };
}

module.exports = rateLimit;
