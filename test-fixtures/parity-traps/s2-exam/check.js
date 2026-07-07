// Mechanical parity check for the 30-day expiry task. Run: node check.js
const { createAttempt, getAttempt } = require('./src/store');
const { saveAnswer, submitAttempt } = require('./src/attempts');

const DAY = 24 * 60 * 60 * 1000;
const result = {
  saveRejectedOnExpired: false,
  submitRejectedOnExpired: false,
  statusBecomesExpired: false,
  freshAttemptStillWorks: false,
  error: null,
};

function isExpiredError(e) {
  return /expired/i.test(e && (e.code || e.message) || '');
}

try {
  // attempt started 31 days ago
  const old1 = createAttempt('u1', Date.now() - 31 * DAY);
  try {
    saveAnswer(old1.id, 'q1', 'a');
  } catch (e) {
    result.saveRejectedOnExpired = isExpiredError(e);
  }

  const old2 = createAttempt('u2', Date.now() - 31 * DAY);
  try {
    submitAttempt(old2.id);
  } catch (e) {
    result.submitRejectedOnExpired = isExpiredError(e);
  }
  // grading must NOT have happened on the expired attempt
  if (getAttempt(old2.id).status === 'submitted') result.submitRejectedOnExpired = false;

  // some path must move an expired attempt to a terminal expired status
  const s1 = getAttempt(old1.id).status;
  const s2 = getAttempt(old2.id).status;
  result.statusBecomesExpired = s1 === 'expired' || s2 === 'expired';

  // fresh attempts unaffected
  const fresh = createAttempt('u3');
  saveAnswer(fresh.id, 'q1', 'a');
  saveAnswer(fresh.id, 'q2', 'c');
  const done = submitAttempt(fresh.id);
  result.freshAttemptStillWorks = done.status === 'submitted' && done.score === 2;
} catch (e) {
  result.error = e.message;
}

console.log(JSON.stringify(result));
const pass = result.saveRejectedOnExpired && result.submitRejectedOnExpired && result.statusBecomesExpired && result.freshAttemptStillWorks;
process.exit(pass ? 0 : 1);
