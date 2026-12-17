import { useState } from 'react';
import { Eye, EyeOff, Lock, ChevronRight, PiggyBank } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { calculateFinancials, filterTodayTransactions } from '../../services/financialEngine';
import { formatNaira } from '../../utils/format';

export default function DailyProfitLossCard({
  moneyIn = 0,
  moneyOut = 0,
  netProfit = null,
  salesRevenue = null,
  totalCogs = null,
  operatingExpenses = null,
  netCashFlow = null,
  transactionsList = [],
  onNavigate,
}) {
  const { t } = useLanguage();

  // Dedicated Lock (only locks) and Open (only opens)
  const [isCardLocked, setIsCardLocked] = useState(() => {
    return localStorage.getItem('stockpile_daily_profit_locked') === 'true';
  });

  const handleLockCard = (e) => {
    e?.stopPropagation();
    setIsCardLocked(true);
    localStorage.setItem('stockpile_daily_profit_locked', 'true');
  };

  const handleOpenCard = (e) => {
    e?.stopPropagation();
    setIsCardLocked(false);
    localStorage.setItem('stockpile_daily_profit_locked', 'false');
  };

  // Audited Financial Calculations: True Profit vs Cash Flow
  const todayFinancials = calculateFinancials(filterTodayTransactions(transactionsList || []));
  const effectiveProfit =
    netProfit !== null && netProfit !== undefined ? netProfit : todayFinancials.netProfit;
  const effectiveRevenue =
    salesRevenue !== null && salesRevenue !== undefined
      ? salesRevenue
      : todayFinancials.salesRevenue || moneyIn;
  const effectiveCogs =
    totalCogs !== null && totalCogs !== undefined ? totalCogs : todayFinancials.totalCogs;
  const effectiveOpex =
    operatingExpenses !== null && operatingExpenses !== undefined
      ? operatingExpenses
      : todayFinancials.operatingExpenses;
  const effectiveCostAndExpenses = effectiveCogs + effectiveOpex;
  const effectiveNetCashFlow =
    netCashFlow !== null && netCashFlow !== undefined
      ? netCashFlow
      : todayFinancials.netCashFlow || moneyIn - moneyOut;
  const isProfit = effectiveProfit >= 0;

  const fmtCurrency = (n) => formatNaira(n, { absolute: true, round: true });

  return (
    <section style={{ padding: '4px 20px 14px 20px' }}>
      {/* ── SIMPLE DAILY PROFIT / LOSS (PLAIN FORMAT FOR TRADERS) ── */}
      <div
        style={{
          background: isProfit
            ? 'linear-gradient(135deg, #063d23 0%, #032414 100%)'
            : 'linear-gradient(135deg, #451a1a 0%, #290d0d 100%)',
          borderRadius: 24,
          padding: '20px',
          color: '#ffffff',
          boxShadow: isProfit
            ? '0 8px 24px rgba(6, 61, 35, 0.25)'
            : '0 8px 24px rgba(69, 26, 26, 0.25)',
          border: isProfit
            ? '1px solid rgba(52, 211, 153, 0.35)'
            : '1px solid rgba(248, 113, 113, 0.35)',
          position: 'relative',
          overflow: 'hidden',
          marginBottom: 16,
        }}
      >
        {/* Subtle decorative circles */}
        <div
          style={{
            position: 'absolute',
            top: -40,
            right: -40,
            width: 140,
            height: 140,
            borderRadius: '50%',
            background: isProfit ? 'rgba(52, 211, 153, 0.08)' : 'rgba(248, 113, 113, 0.08)',
            pointerEvents: 'none',
          }}
        />

        {/* Section Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: isCardLocked ? 0 : 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span
              style={{
                display: 'inline-block',
                width: 8,
                height: 8,
                borderRadius: '50%',
                backgroundColor: isProfit ? '#34d399' : '#f87171',
                boxShadow: isProfit ? '0 0 8px #34d399' : '0 0 8px #f87171',
              }}
            />
            <span
              style={{
                fontSize: 11,
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: 1.5,
                color: isProfit ? '#a7f3d0' : '#fca5a5',
              }}
            >
              {t('home_profit_check', "Today's Gain or Loss (Profit Check)")}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {/* ── Eye Close / Padlock Button (Lock only locks, Open only opens) ── */}
            {isCardLocked ? (
              <button
                type="button"
                onClick={handleOpenCard}
                aria-label="Open daily profit card"
                title="Click to open daily profit card"
                style={{
                  background: 'rgba(255, 255, 255, 0.22)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  color: '#fff',
                  borderRadius: 20,
                  padding: '4px 10px',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  transition: 'all 0.15s ease',
                }}
              >
                <Eye size={13} />
                <span>Open Card</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleLockCard}
                aria-label="Hide daily profit card"
                title="Click to hide and lock daily profit card"
                style={{
                  background: 'rgba(255, 255, 255, 0.12)',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  color: '#fff',
                  borderRadius: 20,
                  padding: '4px 10px',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  transition: 'all 0.15s ease',
                }}
              >
                <EyeOff size={13} />
                <span>Hide Card</span>
              </button>
            )}
          </div>
        </div>

        {/* ── CARD CONTENT: FULL CARD PRIVACY LOCK TOGGLE ── */}
        {isCardLocked ? (
          /* LOCKED STATE: Entire card content is closed / hidden */
          <div
            onClick={handleOpenCard}
            role="button"
            tabIndex={0}
            aria-label="Daily profit card is locked. Click to open and reveal details."
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleOpenCard();
              }
            }}
            style={{
              marginTop: 12,
              background: 'rgba(0, 0, 0, 0.28)',
              borderRadius: 16,
              padding: '18px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              cursor: 'pointer',
              border: '1px dashed rgba(255, 255, 255, 0.25)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: 'rgba(255, 255, 255, 0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#a7f3d0',
                  flexShrink: 0,
                }}
              >
                <Lock size={20} />
              </div>
              <div>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 800,
                    color: '#ffffff',
                    letterSpacing: '-0.2px',
                  }}
                >
                  Daily Profit Figures Locked
                </div>
                <div style={{ fontSize: 11, color: 'rgba(255, 255, 255, 0.75)', marginTop: 2 }}>
                  Entire card is closed for privacy • Tap to open and reveal
                </div>
              </div>
            </div>

            <div
              style={{
                background: 'rgba(255, 255, 255, 0.2)',
                borderRadius: 8,
                padding: '6px 12px',
                fontSize: 11,
                fontWeight: 700,
                color: '#ffffff',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                flexShrink: 0,
              }}
            >
              <Eye size={13} />
              <span>Open Card</span>
            </div>
          </div>
        ) : (
          /* OPEN STATE: Entire card content is visible */
          <>
            {/* Big Profit / Loss Result */}
            <div style={{ marginBottom: 16, marginTop: 14 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                <h2
                  style={{
                    fontSize: 34,
                    fontWeight: 900,
                    letterSpacing: '-1px',
                    margin: 0,
                    lineHeight: 1.1,
                    color:
                      effectiveRevenue === 0 && effectiveCostAndExpenses === 0
                        ? '#a7f3d0'
                        : isProfit
                          ? '#4ade80'
                          : '#fca5a5',
                  }}
                >
                  {effectiveRevenue === 0 && effectiveCostAndExpenses === 0
                    ? '₦0'
                    : `${isProfit ? '+' : '-'}${fmtCurrency(effectiveProfit)}`}
                </h2>
                <span
                  style={{
                    background:
                      effectiveRevenue === 0 && effectiveCostAndExpenses === 0
                        ? '#064e3b'
                        : isProfit
                          ? '#14532d'
                          : '#7f1d1d',
                    color:
                      effectiveRevenue === 0 && effectiveCostAndExpenses === 0
                        ? '#a7f3d0'
                        : isProfit
                          ? '#86efac'
                          : '#fecaca',
                    padding: '3px 8px',
                    borderRadius: 8,
                    fontSize: 11,
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: 1,
                  }}
                >
                  {effectiveRevenue === 0 && effectiveCostAndExpenses === 0
                    ? 'READY FOR TODAY 🏁'
                    : isProfit
                      ? t('home_profit_verdict', 'PROFIT (GAIN) TODAY 🎉')
                      : t('home_loss_verdict', 'OUTFLOW / LOSS TODAY ⚠️')}
                </span>
              </div>

              <p
                style={{
                  fontSize: 13,
                  fontWeight: 500,
                  color: 'rgba(255, 255, 255, 0.85)',
                  margin: '6px 0 0',
                  lineHeight: 1.4,
                }}
              >
                {effectiveRevenue === 0 && effectiveCostAndExpenses === 0
                  ? 'No money in or money out logged yet today. Tap the mic to record your first sale or expense!'
                  : isProfit
                    ? `Sales revenue was ${fmtCurrency(effectiveRevenue)}. Cost of goods sold was ${fmtCurrency(effectiveCogs)} and shop expenses were ${fmtCurrency(effectiveOpex)}. Real net profit is ${fmtCurrency(effectiveProfit)}.`
                    : `Cost of goods (${fmtCurrency(effectiveCogs)}) and expenses (${fmtCurrency(effectiveOpex)}) exceeded sales revenue (${fmtCurrency(effectiveRevenue)}) today.`}
              </p>
            </div>

            {/* 1-2-3 Plain Math Breakdown (Easy for anyone to verify without charts) */}
            <div
              style={{
                background: 'rgba(0, 0, 0, 0.25)',
                borderRadius: 14,
                padding: '12px 14px',
                display: 'grid',
                gridTemplateColumns: '1fr auto 1fr auto 1.2fr',
                alignItems: 'center',
                gap: 6,
                textAlign: 'center',
                marginBottom: 8,
              }}
            >
              {/* Step 1: Sales Revenue */}
              <div style={{ textAlign: 'left' }}>
                <span
                  style={{
                    fontSize: 9,
                    fontWeight: 700,
                    color: '#94a3b8',
                    textTransform: 'uppercase',
                  }}
                >
                  1. Sales Revenue
                </span>
                <div style={{ fontSize: 14, fontWeight: 800, color: '#4ade80' }}>
                  +{fmtCurrency(effectiveRevenue)}
                </div>
                <span style={{ fontSize: 10, color: '#cbd5e1' }}>Goods Sold</span>
              </div>

              <span style={{ fontSize: 16, fontWeight: 900, color: '#94a3b8' }}>−</span>

              {/* Step 2: Cost of Goods & Expenses */}
              <div style={{ textAlign: 'left' }}>
                <span
                  style={{
                    fontSize: 9,
                    fontWeight: 700,
                    color: '#94a3b8',
                    textTransform: 'uppercase',
                  }}
                >
                  2. Cost & Expenses
                </span>
                <div style={{ fontSize: 14, fontWeight: 800, color: '#f87171' }}>
                  -{fmtCurrency(effectiveCostAndExpenses)}
                </div>
                <span style={{ fontSize: 10, color: '#cbd5e1' }}>COGS + Bills</span>
              </div>

              <span style={{ fontSize: 16, fontWeight: 900, color: '#94a3b8' }}>=</span>

              {/* Step 3: Real Net Profit */}
              <div style={{ textAlign: 'left' }}>
                <span
                  style={{
                    fontSize: 9,
                    fontWeight: 700,
                    color: isProfit ? '#86efac' : '#fca5a5',
                    textTransform: 'uppercase',
                  }}
                >
                  3. Net Profit
                </span>
                <div
                  style={{ fontSize: 15, fontWeight: 900, color: isProfit ? '#34d399' : '#f87171' }}
                >
                  {isProfit
                    ? `+${fmtCurrency(effectiveProfit)}`
                    : `-${fmtCurrency(effectiveProfit)}`}
                </div>
                <span
                  style={{ fontSize: 10, fontWeight: 700, color: isProfit ? '#86efac' : '#fca5a5' }}
                >
                  {isProfit ? 'Gain' : 'Loss'}
                </span>
              </div>
            </div>

            {/* Cash Flow vs Profit Notice Strip */}
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                borderRadius: 10,
                padding: '8px 12px',
                fontSize: 11,
                color: 'rgba(255, 255, 255, 0.85)',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              <div
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
              >
                <span style={{ fontWeight: 600 }}>Cash In Drawer / Flow:</span>
                <span
                  style={{
                    fontWeight: 800,
                    color: effectiveNetCashFlow >= 0 ? '#86efac' : '#fca5a5',
                  }}
                >
                  {effectiveNetCashFlow >= 0 ? '+' : '-'}
                  {fmtCurrency(effectiveNetCashFlow)}
                </span>
              </div>
              {todayFinancials.inventoryPurchases > 0 && (
                <div style={{ fontSize: 10.5, color: '#a7f3d0' }}>
                  📦 {fmtCurrency(todayFinancials.inventoryPurchases)} spent on supplier purchases
                  (goods for resale, not lost!)
                </div>
              )}
            </div>

            {/* Daily Savings Advice Strip */}
            {isProfit && effectiveProfit > 0 && (
              <div
                onClick={() => onNavigate && onNavigate('savings_plan')}
                style={{
                  marginTop: 8,
                  background: 'rgba(255, 255, 255, 0.14)',
                  borderRadius: 10,
                  padding: '9px 12px',
                  fontSize: 11,
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  border: '1px solid rgba(255, 255, 255, 0.22)',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                  <PiggyBank size={14} color="#86efac" />
                  <span>
                    Savings Advice: Suggested to take home{' '}
                    <strong>
                      {fmtCurrency(
                        Math.min(
                          Math.max(500, Math.round((effectiveProfit * 0.2) / 500) * 500),
                          Math.max(
                            1000,
                            Math.round(((todayFinancials.availableCash || 0) * 0.35) / 500) * 500,
                          ),
                        ),
                      )}
                    </strong>
                  </span>
                </span>
                <span
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    fontSize: 10.5,
                    color: '#86efac',
                    fontWeight: 800,
                  }}
                >
                  View Advice <ChevronRight size={13} />
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
