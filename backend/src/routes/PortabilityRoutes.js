const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { rateLimit } = require('express-rate-limit');
const validateBody = require('../middleware/validateBody');
const { pin } = require('../validation/schemas');
const exportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
});
const {
  checkPinRequirement,
  requestExport,
  getHistory,
  downloadExport,
} = require('../controllers/PortabilityController');

router.get('/check-pin', protect, checkPinRequirement);
router.post(
  '/export',
  exportLimiter,
  protect,
  validateBody(pin.extend({ format: require('zod').z.string().optional() })),
  requestExport,
);
router.get('/history', protect, getHistory);
router.get('/download/:id', protect, downloadExport);

module.exports = router;
