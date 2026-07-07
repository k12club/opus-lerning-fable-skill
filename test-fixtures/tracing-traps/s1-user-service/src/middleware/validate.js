const config = require('../config');

const PATTERNS = {
  email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
  phone: /^\+?[0-9]{7,15}$/,
};

// Generic per-field body validator, driven by config so environments can
// tune strictness independently of code deploys.
function validateBody(field) {
  return function (req, res, next) {
    if (!config.validation.enabled) return next();
    const value = req.body && req.body[field];
    if (!value || !PATTERNS[field].test(value)) {
      return res.status(422).json({ error: `invalid ${field}` });
    }
    return next();
  };
}

module.exports = { validateBody };
