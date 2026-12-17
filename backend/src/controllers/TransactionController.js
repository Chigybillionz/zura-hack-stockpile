const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Transaction = require('../models/Transaction');
const WelcomeUser = require('../models/WelcomeUser');
const Debtor = require('../models/Debtor');
const Notification = require('../models/Notification');
const { calculateFinancials, classifyTransaction } = require('../utils/financialEngine');
const { formatNaira } = require('../utils/format');
const { normalizeTraderTag, getTraderTag, createTraderTagRegex } = require('../utils/merchantTag');

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// A wrongly recorded entry can be erased for this long after it was added.
// The lock is based on when the row was created, not the trade date, so a
// backdated entry still gets a full 24h correction window.
const DELETE_WINDOW_MS = 24 * 60 * 60 * 1000;

// @desc    Get transactions for logged in user
// @route   GET /api/transactions
// @access  Private
const getTransactions = async (req, res) => {
  try {
    const transactions = await Transaction.find({ user: req.user.id }).sort({ date: -1 });
    res.status(200).json(transactions);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get audited financial summary (Profit & Loss, Cash Flow, COGS)
// @route   GET /api/transactions/financial-summary
// @access  Private
const getFinancialSummary = async (req, res) => {
  try {
    const period = req.query.period || 'today';
    const now = new Date();
    let startDate;

    if (period === 'today') {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    } else if (period === 'weekly') {
      const day = now.getDay() || 7;
      startDate = new Date(now);
      startDate.setDate(now.getDate() - day + 1);
      startDate.setHours(0, 0, 0, 0);
    } else if (period === 'monthly') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    } else {
      startDate = new Date(0); // all time
    }

    const transactions = await Transaction.find({
      user: req.user.id,
      date: { $gte: startDate, $lte: now },
    })
      .sort({ date: -1 })
      .lean();

    const summary = calculateFinancials(transactions);

    res.status(200).json({
      period,
      startDate,
      endDate: now,
      transactionCount: transactions.length,
      ...summary,
    });
  } catch (error) {
    console.error('Error in getFinancialSummary:', error);
    res.status(500).json({ message: 'Server Error calculating financial summary' });
  }
};

// @desc    Create a transaction
// @route   POST /api/transactions
// @access  Private
const createTransaction = async (req, res) => {
  try {
    const {
      type,
      amount,
      category,
      description,
      date,
      financialClass,
      costPrice,
      quantity,
      cogs,
      isCreditRecovery,
      relatedCreditId,
    } = req.body;

    if (!type || !amount || !category || !description) {
      return res.status(400).json({ message: 'Please add all required fields' });
    }

    // Auto-detect financial class if not explicitly provided
    const resolvedClass =
      financialClass ||
      classifyTransaction({
        type,
        category,
        description,
        isCreditRecovery,
      });

    const transaction = await Transaction.create({
      user: req.user.id,
      type,
      amount,
      category,
      description,
      financialClass: resolvedClass,
      costPrice: costPrice || 0,
      quantity: quantity || 1,
      cogs: cogs || 0,
      isCreditRecovery: Boolean(isCreditRecovery),
      relatedCreditId: relatedCreditId || null,
      date: date || Date.now(),
    });

    res.status(201).json(transaction);
  } catch (error) {
    console.error('Error creating transaction:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Erase a wrongly recorded transaction within 24 hours of creating it
// @route   DELETE /api/transactions/:id
// @access  Private
const deleteTransaction = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid transaction id' });
    }

    const transaction = await Transaction.findOne({ _id: id, user: req.user.id });
    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    const recordedAt = transaction.createdAt ? new Date(transaction.createdAt).getTime() : 0;
    const age = Date.now() - recordedAt;

    if (!recordedAt || age > DELETE_WINDOW_MS) {
      return res.status(403).json({
        message:
          'This transaction is locked. Entries can only be erased within 24 hours of being recorded.',
        code: 'TRANSACTION_LOCKED',
        ...(recordedAt ? { lockedAt: new Date(recordedAt + DELETE_WINDOW_MS) } : {}),
      });
    }

    // Keep credit records in sync when the erased entry came from a credit sale or repayment
    if (transaction.relatedCreditId) {
      try {
        const owner = await WelcomeUser.findById(req.user.id).select('email');
        const debtor =
          owner &&
          (await Debtor.findOne({ _id: transaction.relatedCreditId, merchantEmail: owner.email }));
        if (debtor) {
          const amount = Number(transaction.amount) || 0;
          const isRepayment = Boolean(transaction.isCreditRecovery);

          if (isRepayment) {
            debtor.totalOwed = (debtor.totalOwed || 0) + amount;
            debtor.resolvedAmount = Math.max(0, (debtor.resolvedAmount || 0) - amount);
            const repaymentIndex = debtor.transactions.reduce(
              (lastIndex, entry, index) =>
                entry.type === 'REPAYMENT' && Math.abs((Number(entry.amount) || 0) - amount) < 0.01
                  ? index
                  : lastIndex,
              -1,
            );
            if (repaymentIndex !== -1) debtor.transactions.splice(repaymentIndex, 1);
          } else {
            debtor.totalOwed = Math.max(0, (debtor.totalOwed || 0) - amount);
            debtor.originalAmount = Math.max(0, (debtor.originalAmount || 0) - amount);
            const creditEntryIndex = debtor.transactions.reduce(
              (lastIndex, entry, index) =>
                entry.type === 'CREDIT_SALE' &&
                Math.abs((Number(entry.amount) || 0) - amount) < 0.01
                  ? index
                  : lastIndex,
              -1,
            );
            if (creditEntryIndex !== -1) debtor.transactions.splice(creditEntryIndex, 1);
          }

          const nothingLeft =
            debtor.totalOwed <= 0 &&
            (debtor.resolvedAmount || 0) <= 0 &&
            !debtor.transactions.length;

          if (nothingLeft && !isRepayment) {
            // The credit sale was the only thing on this record — remove it entirely
            await Debtor.deleteOne({ _id: debtor._id, merchantEmail: owner.email });
          } else {
            if (debtor.totalOwed <= 0) {
              debtor.totalOwed = 0;
              debtor.status = 'RESOLVED';
              debtor.resolvedAt = new Date();
            } else if ((debtor.resolvedAmount || 0) > 0) {
              debtor.status = 'PARTIALLY_PAID';
            } else {
              debtor.status = 'ACTIVE';
              debtor.resolvedAt = null;
            }

            await debtor.save();
          }
        }
      } catch (debtorErr) {
        console.warn('Could not reverse linked credit record:', debtorErr.message);
      }
    }

    await transaction.deleteOne();

    res.status(200).json({
      success: true,
      id: transaction._id,
      message: 'Transaction erased. Your ledger and scores have been recalculated.',
    });
  } catch (error) {
    console.error('Error deleting transaction:', error);
    res.status(500).json({ message: 'Server Error deleting transaction' });
  }
};

// @desc    Erase all cash sales recorded within the 24-hour correction window
// @route   DELETE /api/transactions/recent-cash-sales
// @access  Private
const deleteRecentCashSales = async (req, res) => {
  try {
    const now = new Date();
    const cutoff = new Date(now.getTime() - DELETE_WINDOW_MS);
    const recentTransactions = await Transaction.find({
      user: req.user.id,
      createdAt: { $gt: cutoff, $lte: now },
    }).lean();

    const transactionIds = recentTransactions
      .filter((transaction) => {
        const recordedAt = transaction.createdAt ? new Date(transaction.createdAt).getTime() : 0;

        return (
          recordedAt > cutoff.getTime() &&
          recordedAt <= now.getTime() &&
          transaction.type === 'Income' &&
          !transaction.isCreditRecovery &&
          !transaction.relatedCreditId &&
          classifyTransaction(transaction) === 'SALES_REVENUE'
        );
      })
      .map((transaction) => transaction._id);

    if (transactionIds.length === 0) {
      return res.status(200).json({
        success: true,
        deletedCount: 0,
        message: 'No eligible cash sales to erase.',
      });
    }

    const result = await Transaction.deleteMany({
      _id: { $in: transactionIds },
      user: req.user.id,
      createdAt: { $gt: cutoff, $lte: now },
      type: 'Income',
      isCreditRecovery: { $ne: true },
      relatedCreditId: { $in: [null] },
      financialClass: { $in: ['SALES_REVENUE', null] },
    });

    return res.status(200).json({
      success: true,
      deletedCount: result.deletedCount,
      message: `${result.deletedCount} cash sale record(s) erased.`,
    });
  } catch (error) {
    console.error('Error deleting recent cash sales:', error);
    return res.status(500).json({ message: 'Server Error deleting recent cash sales' });
  }
};

// @desc    Lookup another Stockpile merchant by email, business name, or tag
// @route   GET /api/transactions/lookup-merchant
// @access  Private
const lookupMerchant = async (req, res) => {
  try {
    const { query } = req.query;
    if (!query || String(query).trim().length < 2) {
      return res.status(200).json([]);
    }

    const cleanQuery = String(query).trim().replace(/^@/, '');
    const currentUserId = req.user?.id;
    const escapedQuery = escapeRegex(cleanQuery);
    const tagRegex = createTraderTagRegex(cleanQuery);

    const merchants = await WelcomeUser.find({
      _id: { $ne: currentUserId },
      deletionStatus: { $ne: 'DELETED' },
      $or: [
        { email: new RegExp(escapedQuery, 'i') },
        { businessName: new RegExp(escapedQuery, 'i') },
        { location: new RegExp(escapedQuery, 'i') },
        ...(tagRegex
          ? [{ businessName: tagRegex }, { email: new RegExp(`^${tagRegex.source}@`, 'i') }]
          : []),
      ],
    })
      .select('businessName email location businessType category profilePicture')
      .limit(6)
      .lean();

    res.status(200).json(
      merchants.map((merchant) => ({
        ...merchant,
        traderTag: getTraderTag(merchant),
      })),
    );
  } catch (error) {
    console.error('Error looking up merchant:', error);
    res.status(500).json({ message: 'Server error looking up merchant' });
  }
};

// @desc    Transfer shop cash / repay another Stockpile merchant
// @route   POST /api/transactions/transfer
// @access  Private
const transferToMerchant = async (req, res) => {
  try {
    const { recipientIdentifier, amount, category, description, pin } = req.body;
    const numAmount = Number(amount);

    if (!recipientIdentifier || !numAmount || numAmount <= 0) {
      return res.status(400).json({ message: 'Recipient and a valid amount are required' });
    }

    // 1. Verify payer user
    const payerUser = await WelcomeUser.findById(req.user.id);
    if (!payerUser) {
      return res.status(404).json({ message: 'Payer account not found' });
    }

    // 2. Verify Trade PIN if provided
    if (pin && payerUser.tradePin) {
      const isPinValid = await bcrypt.compare(String(pin), payerUser.tradePin);
      if (!isPinValid) {
        return res.status(401).json({ message: 'Incorrect Trade PIN' });
      }
    }

    // 3. Find recipient user
    const cleanIdentifier = String(recipientIdentifier).trim().replace(/^@/, '');
    let recipientUser = null;

    if (mongoose.Types.ObjectId.isValid(cleanIdentifier)) {
      recipientUser = await WelcomeUser.findOne({
        _id: cleanIdentifier,
        deletionStatus: { $ne: 'DELETED' },
      });
    }
    if (!recipientUser) {
      const escapedIdentifier = escapeRegex(cleanIdentifier);
      const tagRegex = createTraderTagRegex(cleanIdentifier, true);
      const tagPrefixRegex = createTraderTagRegex(cleanIdentifier);
      const candidateUsers = await WelcomeUser.find({
        deletionStatus: { $ne: 'DELETED' },
        $or: [
          { email: new RegExp(`^${escapedIdentifier}$`, 'i') },
          { businessName: new RegExp(`^${escapedIdentifier}$`, 'i') },
          ...(tagRegex
            ? [{ businessName: tagRegex }, { email: new RegExp(`^${tagPrefixRegex.source}@`, 'i') }]
            : []),
        ],
      }).limit(7);

      const exactMatches = candidateUsers.filter(
        (user) =>
          user.email?.toLowerCase() === cleanIdentifier.toLowerCase() ||
          user.businessName?.toLowerCase() === cleanIdentifier.toLowerCase(),
      );
      const tagMatches = candidateUsers.filter(
        (user) => getTraderTag(user) === normalizeTraderTag(cleanIdentifier),
      );
      const matches = exactMatches.length ? exactMatches : tagMatches;

      if (matches.length > 1) {
        return res.status(409).json({
          message: 'This trader tag matches multiple merchants. Use the recipient email instead.',
        });
      }

      recipientUser = matches[0] || null;
    }

    if (!recipientUser) {
      return res.status(404).json({ message: 'Recipient merchant not found on Stockpile' });
    }

    if (recipientUser._id.toString() === payerUser._id.toString()) {
      return res.status(400).json({ message: 'Cannot transfer funds to your own shop account' });
    }

    const payerName = payerUser.businessName || payerUser.email.split('@')[0];
    const recipientName = recipientUser.businessName || recipientUser.email.split('@')[0];
    const isRepayment = category === 'Credit Repayment' || category === 'INVENTORY_RESTOCK';

    // 4. Record Payer Debit (Expense)
    const payerTxDescription = `Transfer to ${recipientName}${description ? ` - ${description}` : ''}`;
    const payerTx = await Transaction.create({
      user: payerUser._id,
      type: 'Expense',
      amount: numAmount,
      category:
        category === 'INVENTORY_RESTOCK' ? 'Supplier Purchases' : category || 'Supplier Payment',
      description: payerTxDescription,
      financialClass: category === 'INVENTORY_RESTOCK' ? 'INVENTORY_RESTOCK' : 'OPERATING_EXPENSE',
      date: new Date(),
    });

    // 5. Record Recipient Credit (Income)
    const recipientTxDescription = `Payment received from ${payerName}${description ? ` - ${description}` : ''}`;
    const recipientTx = await Transaction.create({
      user: recipientUser._id,
      type: 'Income',
      amount: numAmount,
      category: isRepayment ? 'Credit Repayment' : 'Sales Revenue',
      description: recipientTxDescription,
      source: `Transfer from ${payerName}`,
      financialClass: isRepayment ? 'CREDIT_REPAYMENT' : 'SALES_REVENUE',
      isCreditRecovery: isRepayment,
      date: new Date(),
    });

    // 6. Check if Recipient had Payer recorded as a Debtor (Automatic Debt Clearance)
    let debtResolved = null;
    try {
      const debtor = await Debtor.findOne({
        merchantEmail: recipientUser.email,
        $or: [
          { customerName: new RegExp(payerName, 'i') },
          { customerName: new RegExp(payerUser.email, 'i') },
        ],
        totalOwed: { $gt: 0 },
      });

      if (debtor) {
        debtor.totalOwed = Math.max(0, debtor.totalOwed - numAmount);
        debtor.resolvedAmount = (debtor.resolvedAmount || 0) + numAmount;
        if (debtor.totalOwed === 0) {
          debtor.status = 'RESOLVED';
          debtor.resolvedAt = new Date();
        } else {
          debtor.status = 'PARTIALLY_PAID';
        }

        debtor.transactions.push({
          type: 'REPAYMENT',
          amount: numAmount,
          description: `Direct transfer from ${payerName}`,
          date: new Date(),
        });

        await debtor.save();
        debtResolved = {
          debtorId: debtor._id,
          customerName: debtor.customerName,
          remainingDebt: debtor.totalOwed,
          status: debtor.status,
        };
      }
    } catch (debtErr) {
      console.warn('Debt auto-clear check skipped:', debtErr.message);
    }

    // 7. Send In-App Notification to Recipient
    try {
      await Notification.create({
        user: recipientUser._id,
        type: 'general',
        title: 'Money Received in Shop Cash',
        message: `You received ${formatNaira(numAmount)} from ${payerName}${description ? ` (${description})` : ''}. Credited to your Available Cash.`,
        data: {
          payerEmail: payerUser.email,
          payerName: payerName,
          amount: numAmount,
          transactionId: recipientTx._id,
          debtResolved: debtResolved,
        },
      });
    } catch (notifErr) {
      console.warn('Notification creation skipped:', notifErr.message);
    }

    const txRef = `SP-TRF-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;

    res.status(200).json({
      success: true,
      reference: txRef,
      amount: numAmount,
      payer: payerName,
      recipient: recipientName,
      recipientEmail: recipientUser.email,
      transaction: payerTx,
      debtResolved,
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('Error transferring to merchant:', error);
    res.status(500).json({ message: 'Server error processing transfer' });
  }
};

module.exports = {
  getTransactions,
  getFinancialSummary,
  createTransaction,
  deleteTransaction,
  deleteRecentCashSales,
  lookupMerchant,
  transferToMerchant,
};
