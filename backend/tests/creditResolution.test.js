const assert = require('node:assert/strict');
const { test } = require('node:test');
const { connectMemoryDatabase } = require('./helpers/memoryDatabase');
const WelcomeUser = require('../src/models/WelcomeUser');
const Debtor = require('../src/models/Debtor');
const Transaction = require('../src/models/Transaction');
const { resolveCredit } = require('../src/controllers/DebtorController');

function response() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test('credit repayment updates the debtor and nets an income transaction', async (t) => {
  const closeDatabase = await connectMemoryDatabase();
  t.after(closeDatabase);
  const user = await WelcomeUser.create({
    email: 'repayment@example.test',
    password: 'runtime-generated-test-password',
  });
  const debtor = await Debtor.create({
    merchantEmail: user.email,
    customerName: 'Customer',
    totalOwed: 5000,
  });
  const res = response();

  await resolveCredit(
    { user: { id: user.id }, params: { id: debtor.id }, body: { amount: 2000 } },
    res,
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.debtor.totalOwed, 3000);
  assert.equal(res.body.debtor.resolvedAmount, 2000);
  assert.equal(res.body.debtor.status, 'PARTIALLY_PAID');
  const income = await Transaction.findOne({ user: user._id, relatedCreditId: debtor._id });
  assert.equal(income.type, 'Income');
  assert.equal(income.amount, 2000);
  assert.equal(income.isCreditRecovery, true);
});
