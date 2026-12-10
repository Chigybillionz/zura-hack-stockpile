const assert = require('assert');
const {
  normalizeTraderTag,
  getTraderTag,
  createTraderTagRegex,
} = require('../src/utils/merchantTag');

assert.strictEqual(normalizeTraderTag('@Lunar Enterprise'), 'lunar_enterprise');
assert.strictEqual(
  getTraderTag({ businessName: 'Lunar Enterprise', email: 'owner@example.com' }),
  'lunar_enterprise'
);
assert.strictEqual(
  getTraderTag({ email: 'owner.shop@example.com' }),
  'owner_shop'
);
assert(createTraderTagRegex('lunar_enterprise', true).test('Lunar Enterprise'));
assert(createTraderTagRegex('lunar_ent').test('Lunar Enterprise'));
assert(!createTraderTagRegex('lunar_enterprise', true).test('Lunar Enterprise Ltd'));

console.log('Trader tag normalization and matching tests passed.');
