const express = require('express');
const router = express.Router();
const {
  getTransactions,
  getFinancialSummary,
  createTransaction,
  deleteTransaction,
  deleteRecentCashSales,
  lookupMerchant,
  transferToMerchant,
} = require('../controllers/TransactionController');
const { protect } = require('../middleware/authMiddleware');
const validateBody = require('../middleware/validateBody');
const schemas = require('../validation/schemas');
const { rateLimit } = require('express-rate-limit');
const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

router.route('/financial-summary').get(protect, getFinancialSummary);
router.route('/lookup-merchant').get(protect, lookupMerchant);
router
  .route('/transfer')
  .post(strictLimiter, protect, validateBody(schemas.transfer), transferToMerchant);
router
  .route('/')
  .get(protect, getTransactions)
  .post(protect, validateBody(schemas.transaction), createTransaction);
router.route('/recent-cash-sales').delete(protect, deleteRecentCashSales);
router.route('/:id').delete(protect, deleteTransaction);

module.exports = router;
