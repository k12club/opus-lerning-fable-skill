const defaults = require('./defaults');
const env = require('./env');

function merge(base, override) {
  const out = { ...base };
  for (const [key, value] of Object.entries(override)) {
    if (value === undefined) continue;
    out[key] =
      value && typeof value === 'object' && !Array.isArray(value)
        ? merge(base[key] || {}, value)
        : value;
  }
  return out;
}

module.exports = merge(defaults, env);
