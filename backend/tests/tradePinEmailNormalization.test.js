const assert = require('node:assert/strict');
const { test } = require('node:test');
const bcrypt = require('bcryptjs');
const WelcomeUser = require('../src/models/WelcomeUser');
const { verifyTradePin, hasTradePin } = require('../src/services/WelcomeAuthService');

async function runTradePinUserIdTest() {
  const originalFindById = WelcomeUser.findById;
  const storedPin = await bcrypt.hash('2468', 10);
  const queries = [];

  WelcomeUser.findById = async (userId) => {
    queries.push(userId);
    return { tradePin: storedPin };
  };

  try {
    assert.equal(await verifyTradePin('user-123', '2468'), true);
    assert.equal(await hasTradePin('user-123'), true);
    assert.deepEqual(queries, ['user-123', 'user-123']);
    console.log('PASS: trade PIN checks use authenticated user ID');
  } finally {
    WelcomeUser.findById = originalFindById;
  }
}

test('trade PIN service looks up accounts by authenticated user ID', runTradePinUserIdTest);
