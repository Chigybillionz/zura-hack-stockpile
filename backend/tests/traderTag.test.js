const assert = require('node:assert/strict');
const { test } = require('node:test');
const {
  normalizeTraderTag,
  getTraderTag,
  createTraderTagRegex,
} = require('../src/utils/merchantTag');

test('normalizes trader tags and matches whole names safely', () => {
  assert.equal(normalizeTraderTag('@Lunar Enterprise'), 'lunar_enterprise');
  assert.equal(
    getTraderTag({ businessName: 'Lunar Enterprise', email: 'owner@example.com' }),
    'lunar_enterprise',
  );
  assert.equal(getTraderTag({ email: 'owner.shop@example.com' }), 'owner_shop');
  assert.ok(createTraderTagRegex('lunar_enterprise', true).test('Lunar Enterprise'));
  assert.ok(createTraderTagRegex('lunar_ent').test('Lunar Enterprise'));
  assert.ok(!createTraderTagRegex('lunar_enterprise', true).test('Lunar Enterprise Ltd'));
});
