const assert = require('node:assert/strict');
const { test } = require('node:test');
const { connectMemoryDatabase } = require('./helpers/memoryDatabase');
const WelcomeUser = require('../src/models/WelcomeUser');
const Transaction = require('../src/models/Transaction');
const { getProfileMetrics } = require('../src/services/WelcomeAuthService');

test('profile metrics compare current and previous week income', async (t) => {
  const closeDatabase = await connectMemoryDatabase();
  t.after(closeDatabase);
  const user = await WelcomeUser.create({
    email: 'metrics@example.test',
    password: 'runtime-generated-test-password',
  });
  const now = new Date();
  const current = new Date(now.getTime() - 60 * 60 * 1000);
  const previous = new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000);
  await Transaction.create([
    {
      user: user._id,
      type: 'Income',
      amount: 10000,
      category: 'Sales',
      description: 'Current week',
      date: current,
    },
    {
      user: user._id,
      type: 'Income',
      amount: 8000,
      category: 'Sales',
      description: 'Previous week',
      date: previous,
    },
    {
      user: user._id,
      type: 'Expense',
      amount: 20000,
      category: 'Purchases',
      description: 'Expense excluded',
      date: current,
    },
  ]);

  const metrics = await getProfileMetrics(user._id);
  assert.equal(metrics.currentWeekIncome, 10000);
  assert.equal(metrics.previousWeekIncome, 8000);
  assert.equal(metrics.weeklyGrowth, 25);
});
