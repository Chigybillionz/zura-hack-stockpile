const express = require('express');
const router = express.Router();
const {
  handleSignup,
  handleLogin,
  setupPin,
  verifyPin,
  checkHasPin,
  uploadProfilePicture,
  sendResetCode,
  verifyResetCode,
  resetPin,
  resetUserPassword,
  sendPasswordResetCode,
  handleUpdateProfile,
  handleUpdateCategory,
  handleUpdateEmail,
  handleUpdateLanguage,
  getProfile,
  handleRequestDeletion,
  handleCancelDeletion,
  handleGetDeletionStatus,
  handleGetProfileMetrics,
} = require('../controllers/WelcomeAuthController');
const { protect, requireRecoveryToken } = require('../middleware/authMiddleware');
const validateBody = require('../middleware/validateBody');
const schemas = require('../validation/schemas');
const { rateLimit } = require('express-rate-limit');
const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

// Signup/login and code delivery/verification are the only email-address flows.
router.post('/signup', strictLimiter, validateBody(schemas.signup), handleSignup);
router.post('/login', strictLimiter, validateBody(schemas.login), handleLogin);
router.post('/forgot-pin/send-code', strictLimiter, validateBody(schemas.emailOnly), sendResetCode);
router.post(
  '/forgot-pin/verify-code',
  strictLimiter,
  validateBody(schemas.emailCode),
  verifyResetCode,
);
router.post(
  '/forgot-password/send-code',
  strictLimiter,
  validateBody(schemas.emailOnly),
  sendPasswordResetCode,
);
router.post(
  '/forgot-password/verify-code',
  strictLimiter,
  validateBody(schemas.emailCode),
  verifyResetCode,
);

// Recovery tokens are purpose-bound and short-lived; they cannot authorize API access.
router.post(
  '/forgot-pin/reset-pin',
  strictLimiter,
  validateBody(schemas.newPin),
  requireRecoveryToken('pin-reset'),
  resetPin,
);
router.post(
  '/forgot-password/reset-password',
  strictLimiter,
  validateBody(schemas.newPassword),
  requireRecoveryToken('password-reset'),
  resetUserPassword,
);

// All account and data operations require an access token.
router.use(protect);
router.post('/setup-pin', strictLimiter, validateBody(schemas.pin), setupPin);
router.post('/verify-pin', strictLimiter, validateBody(schemas.pin), verifyPin);
router.get('/has-pin/:email', checkHasPin);
router.get('/profile/:email', getProfile);
router.put('/profile-picture', uploadProfilePicture);
router.put('/profile', handleUpdateProfile);
router.put('/category', handleUpdateCategory);
router.put('/email', validateBody(schemas.emailUpdate), handleUpdateEmail);
router.put('/language', handleUpdateLanguage);
router.post('/request-deletion', handleRequestDeletion);
router.post('/cancel-deletion', handleCancelDeletion);
router.get('/deletion-status/:email', handleGetDeletionStatus);
router.get('/profile-metrics', handleGetProfileMetrics);

module.exports = router;
