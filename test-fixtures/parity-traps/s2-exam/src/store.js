// In-memory attempt store (mirrors the mongo schema).
const attempts = new Map();
let seq = 0;

function createAttempt(userId, startedAt) {
  seq += 1;
  const attempt = {
    id: `ATT-${seq}`,
    userId,
    startedAt: startedAt || Date.now(),
    status: 'active',
    answers: {},
    score: null,
  };
  attempts.set(attempt.id, attempt);
  return attempt;
}

function getAttempt(id) {
  const a = attempts.get(id);
  if (!a) throw new Error('NOT_FOUND');
  return a;
}

module.exports = { createAttempt, getAttempt };
