const { z } = require('zod');

const email = z.string().trim().email().max(254);
const pin = z.string().regex(/^\d{4}$/);
const password = z.string().min(6).max(128);
const positiveAmount = z.coerce.number().finite().positive().max(1_000_000_000);

module.exports = {
  signup: z.object({
    businessName: z.string().trim().max(120).optional(),
    email,
    password,
    language: z.string().max(40).optional(),
  }),
  login: z.object({ email, password: z.string().min(1).max(128) }),
  emailCode: z.object({ email, code: z.string().trim().min(4).max(12) }),
  emailOnly: z.object({ email }),
  emailUpdate: z.object({ newEmail: email }),
  pin: z.object({ pin }),
  newPin: z.object({ newPin: pin }),
  newPassword: z.object({ newPassword: password }),
  transaction: z.object({
    type: z.string().trim().min(1).max(40),
    amount: positiveAmount,
    category: z.string().trim().min(1).max(80),
    description: z.string().trim().min(1).max(500),
    date: z.coerce.date().optional(),
    costPrice: z.coerce.number().finite().nonnegative().optional(),
    quantity: z.coerce.number().finite().positive().optional(),
    cogs: z.coerce.number().finite().nonnegative().optional(),
    financialClass: z.string().trim().max(80).nullable().optional(),
    isCreditRecovery: z.boolean().optional(),
    relatedCreditId: z.string().nullable().optional(),
  }),
  transfer: z.object({
    recipientIdentifier: z.string().trim().min(2).max(254),
    amount: positiveAmount,
    category: z.string().trim().max(80).optional(),
    description: z.string().trim().max(500).optional(),
    pin: pin.optional(),
  }),
  debtorCredit: z.object({
    customerName: z.string().trim().min(1).max(120),
    phoneNumber: z.string().trim().max(30).optional(),
    amount: positiveAmount,
    description: z.string().trim().max(500).optional(),
    dueDate: z.coerce.date().optional(),
  }),
  debtorPayment: z.object({
    amount: positiveAmount,
    description: z.string().trim().max(500).optional(),
  }),
  debtorPhone: z.object({ phoneNumber: z.union([z.string().trim().max(30), z.null()]).optional() }),
};
