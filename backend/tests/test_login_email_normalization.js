const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const WelcomeUser = require('../src/models/WelcomeUser');
const { login } = require('../src/services/WelcomeAuthService');

async function runLoginEmailNormalizationTest() {
  const originalFindOne = WelcomeUser.findOne;
  const originalSign = jwt.sign;
  const hashedPassword = await bcrypt.hash('correct-password', 10);
  let lookup;

  WelcomeUser.findOne = async (query) => {
    lookup = query;
    return {
      _id: 'login-test-user',
      email: 'merchant@example.com',
      password: hashedPassword,
      deletionStatus: 'ACTIVE',
    };
  };
  jwt.sign = () => 'unit-test-token';

  try {
    const result = await login('  MERCHANT@Example.com  ', 'correct-password');

    assert.deepEqual(lookup, { email: 'merchant@example.com' });
    assert.equal(result.user.email, 'merchant@example.com');
    assert.ok(result.token);
    console.log('PASS: login normalizes the email before lookup');
  } finally {
    WelcomeUser.findOne = originalFindOne;
    jwt.sign = originalSign;
  }
}

runLoginEmailNormalizationTest().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
