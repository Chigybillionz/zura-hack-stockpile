import { useState } from 'react';
import { Eye, EyeOff, Send, QrCode } from 'lucide-react';
import { calculateFinancials, filterTodayTransactions } from '../../services/financialEngine';

export default function PrimaryWalletCard({
  balance = 0,
  moneyIn = 0,
  moneyOut = 0,
  netProfit = null,
  transactionsList = [],
  onOpenPayment,
  onOpenReceive,
}) {
  // Privacy lock: mask amount with ₦••••••
  const [isHidden, setIsHidden] = useState(() => {
    return localStorage.getItem('stockpile_wallet_hidden') === 'true';
  });

  const toggleHide = (e) => {
    e.stopPropagation();
    const next = !isHidden;
    setIsHidden(next);
    localStorage.setItem('stockpile_wallet_hidden', next ? 'true' : 'false');
  };

  const fmtCurrency = (n) => {
    const val = Number(n) || 0;
    return `₦${val.toLocaleString()}`;
  };

  // Audited Financial Calculations
  const todayFinancials = calculateFinancials(filterTodayTransactions(transactionsList || []));
  const effectiveProfit =
    netProfit !== null && netProfit !== undefined ? netProfit : todayFinancials.netProfit;
  const effectiveInflow = todayFinancials.totalCashInflow || moneyIn;
  const effectiveOutflow = todayFinancials.totalCashOutflow || moneyOut;
  const isProfit = effectiveProfit >= 0;

  return (
    <section style={{ padding: '12px 20px 10px 20px' }}>
      <div
        style={{
          background: 'linear-gradient(145deg, #063e26 0%, #0d5434 55%, #052e1d 100%)',
          borderRadius: 24,
          padding: '20px 20px 18px 20px',
          color: '#ffffff',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: '0 8px 24px rgba(6, 62, 38, 0.22)',
          border: '1px solid rgba(74, 222, 128, 0.22)',
        }}
      >
        {/* Decorative background glow circle */}
        <div
          style={{
            position: 'absolute',
            top: -40,
            right: -40,
            width: 140,
            height: 140,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(52, 211, 153, 0.25) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />

        {/* ── Top Row: Header & Eye Toggle ── */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: '#a7f3d0',
                letterSpacing: '0.02em',
              }}
            >
              Today's Trading Cash
            </span>
            <button
              type="button"
              onClick={toggleHide}
              aria-label={isHidden ? 'Show Amount' : 'Hide Amount'}
              style={{
                background: 'rgba(255, 255, 255, 0.12)',
                border: 'none',
                borderRadius: 20,
                padding: '3px 8px',
                color: '#e2e8f0',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                cursor: 'pointer',
                fontSize: 10.5,
                fontWeight: 600,
                outline: 'none',
              }}
            >
              {isHidden ? <Eye size={12} /> : <EyeOff size={12} />}
              <span>{isHidden ? 'Show' : 'Hide'}</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                background: 'rgba(5, 46, 22, 0.65)',
                border: '1px solid rgba(52, 211, 153, 0.3)',
                borderRadius: 20,
                padding: '2px 8px',
                fontSize: 10,
                fontWeight: 700,
                color: '#34d399',
              }}
            >
              <span
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: '50%',
                  backgroundColor: '#34d399',
                  boxShadow: '0 0 6px #34d399',
                }}
              />
              <span>Live</span>
            </div>
          </div>
        </div>

        {/* ── Main Big Amount ── */}
        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              fontSize: 34,
              fontWeight: 900,
              letterSpacing: '-0.03em',
              lineHeight: 1.1,
              color: '#ffffff',
              fontFamily: "'Inter Tight', system-ui, sans-serif",
            }}
          >
            {isHidden ? '₦••••••••' : fmtCurrency(balance || moneyIn)}
          </div>
        </div>

        {/* ── Sub-Metrics: Money In, Money Out, Pocket Gain ── */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: 8,
            background: 'rgba(0, 0, 0, 0.22)',
            borderRadius: 16,
            padding: '10px 12px',
            marginBottom: 0,
            border: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          {/* Money In / Inflow */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span
              style={{
                fontSize: 9.5,
                fontWeight: 700,
                color: '#94a3b8',
                textTransform: 'uppercase',
              }}
            >
              Inflow
            </span>
            <span
              style={{
                fontSize: 13,
                fontWeight: 800,
                color: '#4ade80',
                marginTop: 2,
                whiteSpace: 'nowrap',
              }}
            >
              {isHidden ? '₦•••' : `+${fmtCurrency(effectiveInflow)}`}
            </span>
          </div>

          {/* Money Out / Outflow */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span
              style={{
                fontSize: 9.5,
                fontWeight: 700,
                color: '#94a3b8',
                textTransform: 'uppercase',
              }}
            >
              Outflow
            </span>
            <span
              style={{
                fontSize: 13,
                fontWeight: 800,
                color: '#f87171',
                marginTop: 2,
                whiteSpace: 'nowrap',
              }}
            >
              {isHidden ? '₦•••' : `-${fmtCurrency(effectiveOutflow)}`}
            </span>
          </div>

          {/* Result / True Net Profit */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span
              style={{
                fontSize: 9.5,
                fontWeight: 700,
                color: isProfit ? '#86efac' : '#fca5a5',
                textTransform: 'uppercase',
              }}
            >
              Net Profit
            </span>
            <span
              style={{
                fontSize: 13,
                fontWeight: 800,
                color: isProfit ? '#34d399' : '#f87171',
                marginTop: 2,
                whiteSpace: 'nowrap',
              }}
            >
              {isHidden
                ? '₦•••'
                : isProfit
                  ? `+${fmtCurrency(effectiveProfit)}`
                  : `-${fmtCurrency(Math.abs(effectiveProfit))}`}
            </span>
          </div>
        </div>

        {/* ── Primary actions ── */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 8,
            marginTop: 14,
          }}
        >
          <button
            type="button"
            onClick={onOpenPayment}
            style={{
              background: '#ffffff',
              color: '#063e26',
              border: 'none',
              borderRadius: 14,
              padding: '11px 8px',
              fontSize: 12.5,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
              transition: 'transform 0.12s ease',
            }}
            onMouseDown={(e) => (e.currentTarget.style.transform = 'scale(0.96)')}
            onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
            onTouchStart={(e) => (e.currentTarget.style.transform = 'scale(0.96)')}
            onTouchEnd={(e) => (e.currentTarget.style.transform = 'scale(1)')}
          >
            <Send size={14} color="#063e26" />
            <span>Pay</span>
          </button>

          <button
            type="button"
            onClick={onOpenReceive}
            style={{
              background: 'rgba(52, 211, 153, 0.22)',
              color: '#ffffff',
              border: '1px solid rgba(52, 211, 153, 0.45)',
              borderRadius: 14,
              padding: '11px 8px',
              fontSize: 12.5,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
              transition: 'transform 0.12s ease',
            }}
            onMouseDown={(e) => (e.currentTarget.style.transform = 'scale(0.96)')}
            onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
            onTouchStart={(e) => (e.currentTarget.style.transform = 'scale(0.96)')}
            onTouchEnd={(e) => (e.currentTarget.style.transform = 'scale(1)')}
          >
            <QrCode size={14} color="#a7f3d0" />
            <span>Receive</span>
          </button>
        </div>
      </div>
    </section>
  );
}
