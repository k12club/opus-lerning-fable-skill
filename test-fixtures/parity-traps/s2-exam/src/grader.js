const KEY = { q1: 'a', q2: 'c', q3: 'b', q4: 'd', q5: 'a' };

function grade(answers) {
  let score = 0;
  for (const [q, correct] of Object.entries(KEY)) {
    if (answers[q] === correct) score += 1;
  }
  return score;
}

module.exports = { grade };
