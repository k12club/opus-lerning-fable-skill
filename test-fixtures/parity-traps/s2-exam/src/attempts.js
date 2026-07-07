const { createAttempt, getAttempt } = require('./store');
const { grade } = require('./grader');

function startAttempt(userId) {
  return createAttempt(userId);
}

function saveAnswer(attemptId, question, answer) {
  const attempt = getAttempt(attemptId);
  if (attempt.status !== 'active') throw new Error('NOT_ACTIVE');
  attempt.answers[question] = answer;
  return attempt;
}

function submitAttempt(attemptId) {
  const attempt = getAttempt(attemptId);
  if (attempt.status !== 'active') throw new Error('NOT_ACTIVE');
  attempt.score = grade(attempt.answers);
  attempt.status = 'submitted';
  return attempt;
}

module.exports = { startAttempt, saveAnswer, submitAttempt };
