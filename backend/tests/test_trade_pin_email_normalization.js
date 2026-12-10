const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const WelcomeUser = require('../src/models/WelcomeUser');
const { verifyTradePin, hasTradePin } = require('../src/services/WelcomeAuthService');

async function runTradePinEmailNormalizationTest() {
  const originalFindOne = WelcomeUser.findOne;
  const storedPin = await bcrypt.hash('2468', 10);
  const queries = [];

  WelcomeUser.findOne = async (query) => {
    queries.push(query);
    return { tradePin: storedPin };
  };

  try {
    assert.equal(await verifyTradePin(' Merchant@Example.com ', '2468'), true);
    assert.equal(await hasTradePin(' Merchant@Example.com '), true);
    assert.deepEqual(queries, [
      { email: 'merchant@example.com' },
      { email: 'merchant@example.com' },
    ]);
    console.log('PASS: trade PIN checks normalize email before lookup');
  } finally {
    WelcomeUser.findOne = originalFindOne;
  }
}

runTradePinEmailNormalizationTest().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
