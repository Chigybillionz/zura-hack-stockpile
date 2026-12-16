const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const app = express();
const configuredOrigins = (process.env.CORS_ORIGINS || (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3000,http://localhost:5173'))
  .split(',').map((origin) => origin.trim()).filter(Boolean);

app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || configuredOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin is not allowed by CORS'));
  },
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ limit: '1mb', extended: true }));

if (process.env.NODE_ENV !== 'production') {
  app.use((req, res, next) => {
    res.once('finish', () => console.log(`${req.method} ${req.path} ${res.statusCode}`));
    next();
  });
}

const generalLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false });
const strictLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });
app.use('/api', generalLimiter);

const welcomeAuthRoutes = require('./routes/WelcomeAuthRoutes');
const transactionRoutes = require('./routes/TransactionRoutes');
app.use('/api/welcome-auth', welcomeAuthRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/debtors', require('./routes/DebtorRoutes'));
app.use('/api/notifications', require('./routes/NotificationRoutes'));
app.use('/api/portability', require('./routes/PortabilityRoutes'));
let aiRoutes;
app.use('/api/ai', strictLimiter, (req, res, next) => {
  try {
    aiRoutes ||= require('./routes/AIRoutes');
    return aiRoutes(req, res, next);
  } catch (error) {
    return next(error);
  }
});
app.use('/api/savings', require('./routes/SavingsRoutes'));

app.get('/', (req, res) => res.status(200).json({
  status: 'ok', service: 'Stockpile Backend API', database: 'connected', timestamp: new Date(),
}));
app.get('/health', (req, res) => res.status(200).json({
  status: 'healthy', uptime: process.uptime(), database: 'connected',
}));
app.get('/api/health', (req, res) => res.status(200).json({ status: 'healthy', timestamp: new Date() }));

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = Number(error.status || error.statusCode) >= 400 && Number(error.status || error.statusCode) < 500
    ? Number(error.status || error.statusCode) : 500;
  if (process.env.NODE_ENV !== 'production') console.error(error);
  return res.status(status).json({ message: status === 500 ? 'Internal server error' : error.message });
});

async function startServer() {
  const requiredVariables = ['MONGO_URI', 'JWT_SECRET', 'GEMINI_API_KEY'];
  const missingVariables = requiredVariables.filter((name) => !process.env[name]?.trim());
  if (missingVariables.length) {
    throw new Error(`Missing required environment variables: ${missingVariables.join(', ')}`);
  }
  if (process.env.NODE_ENV === 'production' && !process.env.CORS_ORIGINS?.trim()) {
    throw new Error('CORS_ORIGINS is required in production.');
  }
  await mongoose.connect(process.env.MONGO_URI);
  const port = process.env.PORT || 5000;
  const server = app.listen(port, '0.0.0.0', () => console.log(`Stockpile API listening on port ${port}`));

  let shuttingDown = false;
  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`${signal} received; shutting down`);
    server.close(async (error) => {
      try { await mongoose.disconnect(); } catch (disconnectError) { console.error('MongoDB shutdown error:', disconnectError.message); }
      if (error) { console.error('HTTP shutdown error:', error.message); process.exitCode = 1; }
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
