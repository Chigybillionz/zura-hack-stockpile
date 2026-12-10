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
const { protect, protectOrEmail } = require('../middleware/authMiddleware');

router.route('/financial-summary').get(protect, getFinancialSummary);
router.route('/lookup-merchant').get(protectOrEmail, lookupMerchant);
router.route('/transfer').post(protectOrEmail, transferToMerchant);
router.route('/').get(protect, getTransactions).post(protect, createTransaction);
router.route('/recent-cash-sales').delete(protect, deleteRecentCashSales);
router.route('/:id').delete(protect, deleteTransaction);

module.exports = router;
