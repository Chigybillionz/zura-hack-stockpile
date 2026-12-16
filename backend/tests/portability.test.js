const assert = require('node:assert/strict');
const { test } = require('node:test');
const { connectMemoryDatabase } = require('./helpers/memoryDatabase');
const WelcomeUser = require('../src/models/WelcomeUser');
const DataExport = require('../src/models/DataExport');
const PortabilityService = require('../src/services/PortabilityService');

test('data export requires a valid PIN and is stored for the owner', async (t) => {
  const closeDatabase = await connectMemoryDatabase();
  t.after(closeDatabase);
  const user = await WelcomeUser.create({
    email: 'export@example.test',
    password: 'runtime-generated-test-password',
    businessName: 'Example Store',
    tradePin: '1234',
  });

  await assert.rejects(PortabilityService.requestExport(user.id, 'CSV', '0000'), { status: 401 });
  const result = await PortabilityService.requestExport(user.id, 'CSV', '1234');
  assert.equal(result.exportRecord.type, 'CSV');
  assert.ok(result.exportRecord.sizeBytes > 0);
  assert.match(result.downloadData, /STOCKPILE/);
  assert.equal(await DataExport.countDocuments({ user: user._id }), 1);
  assert.equal((await PortabilityService.getUserExports(user.id)).length, 1);
});
