const assert = require('node:assert/strict');
const { test } = require('node:test');
const { connectMemoryDatabase } = require('./helpers/memoryDatabase');
const WelcomeUser = require('../src/models/WelcomeUser');
const Debtor = require('../src/models/Debtor');
const Notification = require('../src/models/Notification');
const { logReminder } = require('../src/controllers/DebtorController');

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

test('reminder logging records a notification and enforces its cooldown', async (t) => {
  const closeDatabase = await connectMemoryDatabase();
  t.after(closeDatabase);
  const user = await WelcomeUser.create({
    email: 'reminder@example.test',
    password: 'runtime-generated-test-password',
  });
  const debtor = await Debtor.create({
    merchantEmail: user.email,
    customerName: 'Customer',
    phoneNumber: '08031234567',
    totalOwed: 2500,
  });
  const req = {
    user: { id: user.id },
    params: { id: debtor.id },
    body: { channel: 'whatsapp', message: 'Payment reminder' },
  };
  const first = response();

  await logReminder(req, first);
  assert.equal(first.statusCode, 200);
  assert.equal(first.body.reminder.amountAtTime, 2500);
  assert.equal(await Notification.countDocuments({ user: user._id, type: 'credit_reminder' }), 1);

  const second = response();
  await logReminder(req, second);
  assert.equal(second.statusCode, 429);
  assert.ok(second.body.retryAfterSec > 0);
});
