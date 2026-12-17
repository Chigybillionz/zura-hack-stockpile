const assert = require('node:assert/strict');
const { test } = require('node:test');
const { connectMemoryDatabase } = require('./helpers/memoryDatabase');
const WelcomeUser = require('../src/models/WelcomeUser');
const DeletionRequest = require('../src/models/DeletionRequest');
const {
  requestAccountDeletion,
  cancelAccountDeletion,
  getDeletionStatus,
} = require('../src/services/WelcomeAuthService');

test('account deletion can be requested and cancelled during the grace period', async (t) => {
  const closeDatabase = await connectMemoryDatabase();
  t.after(closeDatabase);
  const user = await WelcomeUser.create({
    email: 'deletion@example.test',
    password: 'runtime-generated-test-password',
  });

  await assert.rejects(requestAccountDeletion(user.id, 'REMOVE'), { status: 400 });
  const request = await requestAccountDeletion(user.id, 'DELETE');
  assert.equal(request.deletionRequest.status, 'PENDING_DELETION');
  assert.equal((await getDeletionStatus(user.id)).canCancel, true);
  assert.equal((await WelcomeUser.findById(user.id)).deletionStatus, 'PENDING_DELETION');

  const cancelled = await cancelAccountDeletion(user.id);
  assert.equal(cancelled.success, true);
  assert.equal((await WelcomeUser.findById(user.id)).deletionStatus, 'ACTIVE');
  assert.equal((await DeletionRequest.findOne({ user: user._id })).status, 'CANCELLED');
});
