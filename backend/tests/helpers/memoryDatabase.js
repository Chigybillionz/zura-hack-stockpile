const mongoose = require('mongoose');
const crypto = require('node:crypto');
const { MongoMemoryServer } = require('mongodb-memory-server');

async function connectMemoryDatabase() {
  const originalJwtSecret = process.env.JWT_SECRET;
  if (!process.env.JWT_SECRET) process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
  const server = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
  await mongoose.connect(server.getUri());
  return async function closeMemoryDatabase() {
    await mongoose.disconnect();
    await server.stop();
    if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalJwtSecret;
  };
}

module.exports = { connectMemoryDatabase };
