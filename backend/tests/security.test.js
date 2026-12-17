const crypto = require('node:crypto');
const { after, before, test } = require('node:test');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../src/app');
const WelcomeUser = require('../src/models/WelcomeUser');
const Debtor = require('../src/models/Debtor');
const { connectMemoryDatabase } = require('./helpers/memoryDatabase');

const originalJwtSecret = process.env.JWT_SECRET;
const jwtSecret = crypto.randomBytes(32).toString('hex');
let closeDatabase;
let traderA;
let traderB;
let debtorOwnedByB;

before(async () => {
  process.env.JWT_SECRET = jwtSecret;
  closeDatabase = await connectMemoryDatabase();
  traderA = await WelcomeUser.create({
    email: 'trader-a@example.test',
    password: 'not-a-real-password',
  });
  traderB = await WelcomeUser.create({
    email: 'trader-b@example.test',
    password: 'not-a-real-password',
  });
  debtorOwnedByB = await Debtor.create({
    merchantEmail: traderB.email,
    customerName: 'Trader B customer',
    totalOwed: 1200,
  });
});

after(async () => {
  await closeDatabase?.();
  if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = originalJwtSecret;
});

const tokenFor = (user) => jwt.sign({ id: String(user._id) }, jwtSecret, { expiresIn: '5m' });

test('protected debtor routes reject missing, invalid, and email-only credentials', async () => {
  const noToken = await request(app).get('/api/debtors').set('x-user-email', traderA.email);
  const invalidToken = await request(app)
    .get('/api/debtors')
    .set('Authorization', 'Bearer invalid-token');
  const emailQuery = await request(app).get(
    `/api/debtors?email=${encodeURIComponent(traderA.email)}`,
  );

  for (const response of [noToken, invalidToken, emailQuery]) {
    if (response.status !== 401) throw new Error(`Expected 401, received ${response.status}`);
  }
});

test('a trader cannot fetch another trader’s debtor by ID', async () => {
  const response = await request(app)
    .get(`/api/debtors/${debtorOwnedByB._id}`)
    .set('Authorization', `Bearer ${tokenFor(traderA)}`);

  if (response.status !== 404) throw new Error(`Expected 404, received ${response.status}`);
});
