const assert = require('node:assert/strict');
const { test } = require('node:test');
const Transaction = require('../src/models/Transaction');
const { deleteRecentCashSales } = require('../src/controllers/TransactionController');

test("bulk deletion removes only the signed-in user's recent cash sales", async () => {
  const originalFind = Transaction.find;
  const originalDeleteMany = Transaction.deleteMany;
  const now = Date.now();
  const recent = new Date(now - 60 * 60 * 1000);
  const records = [
    {
      _id: 'cash-sale',
      type: 'Income',
      category: 'Sales',
      description: 'Cash sale',
      financialClass: 'SALES_REVENUE',
      createdAt: recent,
    },
    {
      _id: 'legacy-cash-sale',
      type: 'Income',
      category: 'Sales',
      description: 'Older-format cash sale',
      createdAt: recent,
    },
    {
      _id: 'credit-sale',
      type: 'Income',
      category: 'Credit sale',
      description: 'Credit sale',
      financialClass: 'CREDIT_SALE',
      createdAt: recent,
    },
    {
      _id: 'repayment',
      type: 'Income',
      category: 'Credit Repayment',
      description: 'Debt repayment',
      financialClass: 'CREDIT_REPAYMENT',
      isCreditRecovery: true,
      createdAt: recent,
    },
    {
      _id: 'linked-sale',
      type: 'Income',
      category: 'Sales',
      description: 'Linked credit record',
      financialClass: 'SALES_REVENUE',
      relatedCreditId: 'debtor-1',
      createdAt: recent,
    },
    {
      _id: 'expense',
      type: 'Expense',
      category: 'Stock',
      description: 'Restock',
      createdAt: recent,
    },
    {
      _id: 'old-sale',
      type: 'Income',
      category: 'Sales',
      description: 'Old cash sale',
      financialClass: 'SALES_REVENUE',
      createdAt: new Date(now - 25 * 60 * 60 * 1000),
    },
    {
      _id: 'future-sale',
      type: 'Income',
      category: 'Sales',
      description: 'Future-dated record',
      financialClass: 'SALES_REVENUE',
      createdAt: new Date(now + 60 * 1000),
    },
  ];

  try {
    Transaction.find = (filter) => {
      assert.equal(filter.user, 'user-1');
      assert.ok(filter.createdAt.$gt instanceof Date);
      assert.ok(filter.createdAt.$lte instanceof Date);
      return { lean: async () => records };
    };

    Transaction.deleteMany = async (filter) => {
      assert.deepEqual(filter._id.$in, ['cash-sale', 'legacy-cash-sale']);
      assert.equal(filter.user, 'user-1');
      assert.equal(filter.type, 'Income');
      assert.ok(filter.createdAt.$gt instanceof Date);
      assert.deepEqual(filter.isCreditRecovery, { $ne: true });
      assert.deepEqual(filter.relatedCreditId, { $in: [null] });
      assert.deepEqual(filter.financialClass, { $in: ['SALES_REVENUE', null] });
      return { deletedCount: 2 };
    };

    const response = {
      statusCode: null,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        this.body = body;
        return this;
      },
    };

    await deleteRecentCashSales({ user: { id: 'user-1' } }, response);

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.deletedCount, 2);
  } finally {
    Transaction.find = originalFind;
    Transaction.deleteMany = originalDeleteMany;
  }
});
