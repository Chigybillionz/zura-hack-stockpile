const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const validateBody = require('../middleware/validateBody');
const schemas = require('../validation/schemas');
const {
  getDebtors,
  getDebtorById,
  updateDebtorPhone,
  addCreditTransaction,
  logRepayment,
  resolveCredit,
  logReminder,
} = require('../controllers/DebtorController');

router.use(protect);
router.get('/', getDebtors);
router.get('/:id', getDebtorById);
router.post('/credit', validateBody(schemas.debtorCredit), addCreditTransaction);
router.post('/:id/repay', validateBody(schemas.debtorPayment), logRepayment);
router.post('/:id/resolve', validateBody(schemas.debtorPayment), resolveCredit);
router.post('/:id/remind', logReminder);
router.patch('/:id/phone', validateBody(schemas.debtorPhone), updateDebtorPhone);

module.exports = router;
