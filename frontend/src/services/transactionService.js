import apiClient from './api';

/**
 * Creates a new transaction
 */
export const createTransaction = async (transactionData) => {
  return apiClient('/transactions', {
    method: 'POST',
    body: JSON.stringify(transactionData),
  });
};

/**
 * Fetches all transactions for the logged in user
 */
export const getTransactions = async () => {
  return apiClient('/transactions', {
    method: 'GET',
  });
};

/**
 * Erases a transaction that was added by mistake.
 * The backend only allows this within 24 hours of recording it.
 */
export const deleteTransaction = async (transactionId) => {
  return apiClient(`/transactions/${transactionId}`, {
    method: 'DELETE',
  });
};

/**
 * Erases all cash sale records created within the 24-hour correction window.
 */
export const deleteRecentCashSales = async () => {
  return apiClient('/transactions/recent-cash-sales', {
    method: 'DELETE',
  });
};

/**
 * Look up other Stockpile merchants by store tag, name, or email
 */
export const lookupMerchant = async (query) => {
  return apiClient(`/transactions/lookup-merchant?query=${encodeURIComponent(query)}`, {
    method: 'GET',
  });
};

/**
 * Transfer funds / send repayment to another Stockpile merchant (updates both accounts)
 */
export const transferToMerchant = async (transferData) => {
  return apiClient('/transactions/transfer', {
    method: 'POST',
    body: JSON.stringify(transferData),
  });
};
