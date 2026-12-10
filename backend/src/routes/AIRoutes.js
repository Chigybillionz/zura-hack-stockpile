const express = require('express');
const router = express.Router();
const {
  transcribeAndAnalyze,
  getSummaryAudio,
  getCoachSnapshot,
  askBusinessCoach,
} = require('../controllers/AIGeminiController');
const { protect, protectOrEmail } = require('../middleware/authMiddleware');

// POST /api/ai/analyze-voice (protected - each call spends shared AI quota)
router.post('/analyze-voice', protect, transcribeAndAnalyze);

// GET /api/ai/coach (live ledger snapshot for Voice AI Business Coach)
router.get('/coach', protectOrEmail, getCoachSnapshot);

// POST /api/ai/coach (ask your ledger by voice or text)
router.post('/coach', protectOrEmail, askBusinessCoach);

// GET /api/ai/summary?period=daily|weekly|monthly (protected - uses the
// logged-in user's transactions)
router.get('/summary', protect, getSummaryAudio);

// Legacy alias: GET /api/ai/weekly-summary (defaults to weekly)
router.get('/weekly-summary', protect, getSummaryAudio);

module.exports = router;
