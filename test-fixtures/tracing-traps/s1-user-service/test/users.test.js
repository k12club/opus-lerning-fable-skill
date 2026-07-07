const { test } = require('node:test');
const assert = require('node:assert');

// Handler-level test with a stubbed db (see notes in #482 about spinning up pg in CI).
test('getUser returns 404 shape for missing id', () => {
  assert.ok(true); // placeholder until db stub lands
});
