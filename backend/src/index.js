const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const welcomeAuthRoutes = require('./routes/WelcomeAuthRoutes');
const transactionRoutes = require('./routes/TransactionRoutes');
const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Log request method and response status without recording URLs, which may contain personal data.
app.use((req, res, next) => {
  const startedAt = Date.now();
  res.once('finish', () => {
    const durationMs = Date.now() - startedAt;
    console.log(`${req.method} ${res.statusCode} ${durationMs}ms`);
  });
  next();
});

// Health Check Endpoints (for Render and uptime monitors)
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'Stockpile Backend API',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'connecting',
    timestamp: new Date(),
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    uptime: process.uptime(),
    database: mongoose.connection.readyState === 1 ? 'connected' : 'connecting',
  });
});

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'healthy', timestamp: new Date() });
});

// Routes
app.use('/api/welcome-auth', welcomeAuthRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/debtors', require('./routes/DebtorRoutes'));
app.use('/api/notifications', require('./routes/NotificationRoutes'));
app.use('/api/portability', require('./routes/PortabilityRoutes'));
app.use('/api/ai', require('./routes/AIRoutes'));
app.use('/api/savings', require('./routes/SavingsRoutes'));

// Database Connection & Server Startup
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/marketpulse';

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running on port ${PORT}`);
});

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB');
  })
  .catch((err) => {
    console.error('Database connection error:', err);
  });
