require('./config/env').validateEnvironment();
const app = require('./app');
const { connectDatabase, disconnectDatabase } = require('./config/db');
const logger = require('./utils/logger');

async function startServer() {
  await connectDatabase();
  const port = process.env.PORT || 5000;
  const server = app.listen(port, '0.0.0.0', () =>
    logger.info(`Stockpile API listening on port ${port}`),
  );

  let shuttingDown = false;
  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info(`${signal} received; shutting down`);
    server.close(async (error) => {
      try {
        await disconnectDatabase();
      } catch (disconnectError) {
        console.error('MongoDB shutdown error:', disconnectError.message);
      }
      if (error) {
        console.error('HTTP shutdown error:', error.message);
        process.exitCode = 1;
      }
    });
  };
  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));
  return server;
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error(`Backend startup failed: ${error.message}`);
    process.exit(1);
  });
}

module.exports = { app, startServer };
