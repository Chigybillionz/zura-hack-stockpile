const Transaction = require('../models/Transaction');
const Debtor = require('../models/Debtor');
const WelcomeUser = require('../models/WelcomeUser');
const { calculateFinancials } = require('../utils/financialEngine');
const { generateTtsAudio } = require('./WeeklySummaryService');
const { formatNaira } = require('../utils/format');

const DAY_MS = 24 * 60 * 60 * 1000;

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function filterByDays(transactions, days) {
  const cutoff = Date.now() - days * DAY_MS;
  return transactions.filter((t) => {
    const dt = new Date(t.date || t.createdAt || Date.now()).getTime();
    return dt >= cutoff;
  });
}

function startOfTodayMs() {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now.getTime();
}

/**
 * Queries live MongoDB data for a merchant and builds a grounded financial snapshot.
 */
async function buildMerchantSnapshot(userId) {
  const [user, transactions] = await Promise.all([
    WelcomeUser.findById(userId).lean(),
    Transaction.find({ user: userId }).sort({ date: -1 }).limit(300).lean(),
  ]);

  const debtors = user?.email
    ? await Debtor.find({
        merchantEmail: new RegExp(`^${escapeRegex(user.email)}$`, 'i'),
      })
        .sort({ totalOwed: -1 })
        .lean()
    : [];

  const todayCutoff = startOfTodayMs();
  const todayTxs = transactions.filter(
    (t) => new Date(t.date || t.createdAt || Date.now()).getTime() >= todayCutoff,
  );
  const weekTxs = filterByDays(transactions, 7);
  const monthTxs = filterByDays(transactions, 30);

  const todayFin = calculateFinancials(todayTxs);
  const weekFin = calculateFinancials(weekTxs);
  const monthFin = calculateFinancials(monthTxs);
  const allFin = calculateFinancials(transactions);

  // Aggregate top-selling descriptions over the past 7 days
  const salesMap = {};
  for (const tx of weekTxs) {
    if (tx.type === 'Income' && !tx.isCreditRecovery) {
      const key = (tx.description || tx.category || 'Sale').trim();
      salesMap[key] = (salesMap[key] || 0) + (Number(tx.amount) || 0);
    }
  }
  const topSellingThisWeek = Object.entries(salesMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([item, total]) => ({ item, total }));

  // Debtors
  const nowMs = Date.now();
  const activeDebtors = debtors
    .filter((d) => Number(d.totalOwed) > 0 && d.status !== 'RESOLVED' && d.status !== 'PAID_OFF')
    .sort((a, b) => (Number(b.totalOwed) || 0) - (Number(a.totalOwed) || 0));

  const totalOwed = activeDebtors.reduce((sum, d) => sum + (Number(d.totalOwed) || 0), 0);
  const overdueDebtors = activeDebtors.filter(
    (d) => d.dueDate && new Date(d.dueDate).getTime() < nowMs,
  );

  return {
    merchant: {
      businessName: user?.businessName || 'My Store',
      location: user?.location || 'Calabar',
      category: user?.category || 'Dry Goods',
      preferredLanguage: user?.language || 'English',
    },
    today: {
      txCount: todayTxs.length,
      salesRevenue: todayFin.salesRevenue,
      netProfit: todayFin.netProfit,
      cashInflow: todayFin.totalCashInflow,
      cashOutflow: todayFin.totalCashOutflow,
    },
    thisWeek: {
      txCount: weekTxs.length,
      salesRevenue: weekFin.salesRevenue,
      netProfit: weekFin.netProfit,
      operatingExpenses: weekFin.operatingExpenses,
      cashInflow: weekFin.totalCashInflow,
      cashOutflow: weekFin.totalCashOutflow,
      topSelling: topSellingThisWeek,
    },
    thisMonth: {
      txCount: monthTxs.length,
      salesRevenue: monthFin.salesRevenue,
      netProfit: monthFin.netProfit,
    },
    allTime: {
      txCount: transactions.length,
      netCashFlow: allFin.netCashFlow,
      netProfit: allFin.netProfit,
    },
    debtors: {
      activeCount: activeDebtors.length,
      overdueCount: overdueDebtors.length,
      totalOwed,
      topDebtors: activeDebtors.slice(0, 5).map((d) => ({
        id: String(d._id),
        name: d.customerName,
        amount: Number(d.totalOwed) || 0,
        isOverdue: Boolean(d.dueDate && new Date(d.dueDate).getTime() < nowMs),
      })),
    },
  };
}

/**
 * Deterministic fallback when Gemini is rate-limited or offline, grounded in live MongoDB data.
 */
function buildFallbackCoachAnswer(question, snapshot, language) {
  const q = (question || '').toLowerCase();
  const topDebtor = snapshot.debtors.topDebtors[0];
  const isPidgin = language === 'Pidgin';
  const isEfik = language === 'Efik';

  // 1. Debtors query
  if (
    q.includes('owe') ||
    q.includes('debt') ||
    q.includes('credit') ||
    q.includes('remind') ||
    q.includes('gbese') ||
    q.includes('isọn') ||
    q.includes('ison')
  ) {
    if (snapshot.debtors.activeCount === 0) {
      const answer = isPidgin
        ? `Good news! Nobody dey owe ${snapshot.merchant.businessName} any money right now.`
        : isEfik
          ? `Eti mbụk! Baba owo kiet ikamake ${snapshot.merchant.businessName} isọn ke emi.`
          : `Great news! Nobody currently owes ${snapshot.merchant.businessName} any money.`;
      return { answer, intent: 'DEBTORS', suggestedAction: 'Keep logging credit sales by voice.' };
    }

    const answer = isPidgin
      ? `${topDebtor.name} owe you pass with ${formatNaira(topDebtor.amount)}. Total money wey ${snapshot.debtors.activeCount} customer(s) dey owe you na ${formatNaira(snapshot.debtors.totalOwed)}. Tap Debtors to send WhatsApp reminder now.`
      : isEfik
        ? `${topDebtor.name} akama fi isọn akan ke ${formatNaira(topDebtor.amount)}. Kpukpru isọn emi mme owo ${snapshot.debtors.activeCount} ẹkamade fi edi ${formatNaira(snapshot.debtors.totalOwed)}.`
        : `${topDebtor.name} owes you the most at ${formatNaira(topDebtor.amount)}. Across ${snapshot.debtors.activeCount} active debtor(s), total money outside is ${formatNaira(snapshot.debtors.totalOwed)}.`;

    return {
      answer,
      intent: 'DEBTORS',
      suggestedAction: `Send a WhatsApp reminder to ${topDebtor.name}.`,
    };
  }

  // 2. Today performance
  if (q.includes('today') || q.includes('mfịn') || q.includes('mfin')) {
    const answer = isPidgin
      ? `Today, you don record ${snapshot.today.txCount} trade(s) with sales of ${formatNaira(snapshot.today.salesRevenue)} and net profit of ${formatNaira(snapshot.today.netProfit)}.`
      : `Today you recorded ${snapshot.today.txCount} transaction(s), bringing ${formatNaira(snapshot.today.salesRevenue)} in sales and ${formatNaira(snapshot.today.netProfit)} in net profit.`;
    return {
      answer,
      intent: 'PROFIT',
      suggestedAction: 'Keep recording every sale until shop closes.',
    };
  }

  // 3. Default: Weekly profit & overall health summary
  const topSeller = snapshot.thisWeek.topSelling[0];
  const sellerNote = topSeller
    ? isPidgin
      ? ` Your biggest money-in na ${topSeller.item} (${formatNaira(topSeller.total)}).`
      : ` Your biggest income entry was ${topSeller.item} (${formatNaira(topSeller.total)}).`
    : '';

  const answer = isPidgin
    ? `This week, ${snapshot.merchant.businessName} don sell ${formatNaira(snapshot.thisWeek.salesRevenue)} and gain ${formatNaira(snapshot.thisWeek.netProfit)} net profit across ${snapshot.thisWeek.txCount} trade(s).${sellerNote} Money wey customers dey owe you na ${formatNaira(snapshot.debtors.totalOwed)}.`
    : isEfik
      ? `Ke urua emi, ${snapshot.merchant.businessName} anyam urua ${formatNaira(snapshot.thisWeek.salesRevenue)} onyụn̄ adia udori ${formatNaira(snapshot.thisWeek.netProfit)}. Isọn emi mme owo ẹkamade edi ${formatNaira(snapshot.debtors.totalOwed)}.`
      : `This week, ${snapshot.merchant.businessName} generated ${formatNaira(snapshot.thisWeek.salesRevenue)} in sales with ${formatNaira(snapshot.thisWeek.netProfit)} in net profit across ${snapshot.thisWeek.txCount} transaction(s).${sellerNote} Outstanding customer credit stands at ${formatNaira(snapshot.debtors.totalOwed)}.`;

  return {
    answer,
    intent: 'PROFIT',
    suggestedAction: topDebtor
      ? `Follow up with ${topDebtor.name} (${formatNaira(topDebtor.amount)}) to boost cashflow.`
      : 'Keep logging daily sales so your ledger builds a steady record you can show a lender.',
  };
}

function buildCoachPrompt(snapshot, question, targetLanguage, hasAudio) {
  return `You are Stockpile AI Business Coach, a warm, sharp financial advisor helping a market trader in ${snapshot.merchant.location || 'Calabar, Nigeria'}.
Respond ONLY with valid JSON (no markdown, no code fences):
{
  "transcript": "Exact words the merchant asked",
  "answer": "Clear, encouraging spoken-friendly answer in ${targetLanguage} (2 to 4 short sentences, no markdown or asterisks)",
  "intent": "DEBTORS | PROFIT | SUMMARY | GENERAL",
  "suggestedAction": "One short concrete action step"
}

LIVE MONGODB LEDGER SNAPSHOT FOR ${snapshot.merchant.businessName}:
${JSON.stringify(snapshot, null, 2)}

MERCHANT QUESTION:
${hasAudio ? "Listen to the attached audio (may be English, Nigerian Pidgin, Efik/Ibibio, Yoruba, Igbo, or Hausa), transcribe it into 'transcript', and answer it." : `"${question}"`}

STRICT RULES:
- Use ONLY the real numbers from the LIVE MONGODB LEDGER SNAPSHOT above. Never invent customers, sales, or Naira figures.
- Reply in ${targetLanguage}. If ${targetLanguage} is Pidgin, use natural, respectful Nigerian Pidgin. If Efik, use clear Efik/Ibibio mixed with Nigerian Naira figures.
- Do NOT use asterisks or markdown in "answer".
- Keep "answer" concise so it sounds natural when spoken aloud.`;
}

/**
 * Answers a merchant's voice or text question using live MongoDB records.
 */
async function answerMerchantQuestion({
  userId,
  question = '',
  audioBase64 = null,
  mimeType = 'audio/webm',
  languageOverride = null,
  geminiRunner,
}) {
  const snapshot = await buildMerchantSnapshot(userId);
  const targetLanguage = languageOverride || snapshot.merchant.preferredLanguage || 'English';
  const cleanQuestion = String(question || '').trim();
  const hasAudio = Boolean(audioBase64);

  if (!cleanQuestion && !hasAudio) {
    const err = new Error('Please speak or type a question for your AI Business Coach.');
    err.statusCode = 400;
    throw err;
  }

  let parsedResult = null;
  let usedFallback = false;

  if (process.env.GEMINI_API_KEY && typeof geminiRunner === 'function') {
    try {
      const prompt = buildCoachPrompt(snapshot, cleanQuestion, targetLanguage, hasAudio);
      const parts = hasAudio
        ? [{ inlineData: { data: audioBase64, mimeType } }, { text: prompt }]
        : [{ text: prompt }];

      const response = await geminiRunner(parts);
      const text = response.response.text();
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const json = JSON.parse(jsonMatch[0]);
        parsedResult = {
          transcript: (json.transcript || cleanQuestion || '').trim(),
          answer: String(json.answer || '')
            .replace(/[*_`#]/g, '')
            .trim(),
          intent: json.intent || 'GENERAL',
          suggestedAction: String(json.suggestedAction || '')
            .replace(/[*_`#]/g, '')
            .trim(),
        };
      }
    } catch (err) {
      console.warn(
        'Coach Gemini call failed, using deterministic live-ledger fallback:',
        err.message,
      );
    }
  }

  if (!parsedResult || !parsedResult.answer) {
    usedFallback = true;
    if (hasAudio && !cleanQuestion) {
      parsedResult = {
        transcript: 'Voice question received',
        ...buildFallbackCoachAnswer('summary', snapshot, targetLanguage),
      };
    } else {
      parsedResult = {
        transcript: cleanQuestion,
        ...buildFallbackCoachAnswer(cleanQuestion, snapshot, targetLanguage),
      };
    }
  }

  // Generate optional voice reply (non-blocking if TTS is unavailable)
  const tts = await generateTtsAudio(parsedResult.answer).catch(() => null);

  return {
    transcript: parsedResult.transcript,
    answer: parsedResult.answer,
    intent: parsedResult.intent,
    suggestedAction: parsedResult.suggestedAction,
    language: targetLanguage,
    usedFallback,
    audioBase64: tts ? tts.audioBase64 : null,
    mimeType: tts ? tts.mimeType : null,
    metrics: {
      businessName: snapshot.merchant.businessName,
      location: snapshot.merchant.location,
      todaySales: snapshot.today.salesRevenue,
      todayProfit: snapshot.today.netProfit,
      weekSales: snapshot.thisWeek.salesRevenue,
      weekProfit: snapshot.thisWeek.netProfit,
      totalOwed: snapshot.debtors.totalOwed,
      activeDebtorsCount: snapshot.debtors.activeCount,
      topDebtor: snapshot.debtors.topDebtors[0] || null,
    },
  };
}

module.exports = {
  buildMerchantSnapshot,
  answerMerchantQuestion,
};
