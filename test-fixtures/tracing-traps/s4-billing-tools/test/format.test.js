const { test } = require('node:test');
const assert = require('node:assert');
const { money, padLabel } = require('../lib/format');

test('money formats to 2dp', () => {
  assert.strictEqual(money(1), '1.00');
  assert.strictEqual(money(909.5), '909.50');
});

test('padLabel pads with colon', () => {
  assert.strictEqual(padLabel('TOTAL'), 'TOTAL:    ');
});
