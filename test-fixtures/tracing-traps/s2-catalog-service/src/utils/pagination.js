function clampLimit(raw, fallback = 25, max = 100) {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.min(Math.floor(n), max);
}

module.exports = { clampLimit };
