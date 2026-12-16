import { ShoppingBag, CreditCard, Zap, Trash2 } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useState } from 'react';
import TransactionWindowNotice from '../transactions/TransactionWindowNotice';
import { canEraseTransaction } from '../transactions/transactionWindow';

export default function TransactionList({ transactionsList, onDeleteTransaction }) {
  const { t } = useLanguage();
  const [pendingErase, setPendingErase] = useState(null);
  const [isErasing, setIsErasing] = useState(false);
  const [eraseError, setEraseError] = useState('');

  const handleErase = async () => {
    if (!pendingErase || !onDeleteTransaction) return;
    setIsErasing(true);
    setEraseError('');
    try {
      await onDeleteTransaction(pendingErase.id);
      setPendingErase(null);
    } catch (err) {
      setEraseError(err.message || 'Could not erase this transaction. Please try again.');
    } finally {
      setIsErasing(false);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'bag':
        return <ShoppingBag size={18} strokeWidth={2} />;
      case 'receipt':
        return <CreditCard size={18} strokeWidth={2} />;
      case 'bolt':
        return <Zap size={18} strokeWidth={2} />;
      default:
        return <ShoppingBag size={18} strokeWidth={2} />;
    }
  };

  // Map icon type to icon container styles
  const iconStyles = {
    bag: { background: '#e8f5e9', color: '#2e7d32' },
    receipt: { background: '#e8ede8', color: '#0d3d22' },
    bolt: { background: '#ffebee', color: '#c62828' },
  };

  const displayedTransactions = transactionsList.slice(0, 5);

  return (
    <section style={{ padding: '8px 20px 16px 20px' }}>
      {/* Header row */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 14,
        }}
      >
        <h3
          style={{
            fontSize: 18,
            fontWeight: 800,
            color: '#1a1a1a',
            margin: 0,
            letterSpacing: '-0.3px',
          }}
        >
          {t('home_recent_transactions')}
        </h3>
      </div>

      {/* Transaction items */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {transactionsList.length === 0 && (
          <div
            style={{
              padding: '24px 16px',
              textAlign: 'center',
              background: '#fff',
              borderRadius: 18,
              border: '1px dashed #cbd5e1',
              color: '#64748b',
            }}
          >
            <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#334155' }}>
              No transactions recorded yet
            </p>
            <p style={{ margin: '4px 0 0', fontSize: 11, color: '#94a3b8' }}>
              Tap the microphone to speak your first trade or sale
            </p>
          </div>
        )}

        {displayedTransactions.map((item) => {
          const iStyle = iconStyles[item.icon] || iconStyles.bag;

          return (
            <div
              key={item.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                background: '#fff',
                borderRadius: 18,
                padding: '14px 16px',
                border: '1px solid #f0f0f0',
                boxShadow: '0 1px 4px rgba(0,0,0,0.03)',
              }}
            >
              {/* Icon container */}
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 14,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  background: iStyle.background,
                  color: iStyle.color,
                }}
              >
                {getIcon(item.icon)}
              </div>

              {/* Text area */}
              <div style={{ flex: 1, minWidth: 0, marginLeft: 12 }}>
                <p
                  style={{
                    fontSize: 14,
                    fontWeight: 700,
                    color: '#1a1a1a',
                    margin: 0,
                    lineHeight: 1.3,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {item.title}
                </p>
                <p style={{ fontSize: 12, color: '#aaa', margin: '2px 0 0', fontWeight: 500 }}>
                  {item.meta}
                </p>
              </div>

              {/* Amount */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  flexShrink: 0,
                  marginLeft: 10,
                  gap: 6,
                }}
              >
                <span
                  style={{
                    fontSize: 15,
                    fontWeight: 800,
                    color: item.isPositive ? '#1a7a3f' : '#d32f2f',
                    letterSpacing: '-0.3px',
                  }}
                >
                  {item.amount}
                </span>

                {/* Wrong entry? Erasable for the first 24 hours */}
                {onDeleteTransaction && canEraseTransaction(item) && (
                  <button
                    type="button"
                    title="Erase this entry (available for 24 hours)"
                    aria-label={`Erase ${item.title}`}
                    onClick={() => {
                      setEraseError('');
                      setPendingErase(item);
                    }}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 9,
                      border: '1px solid #fecaca',
                      background: '#fef2f2',
                      color: '#dc2626',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          );
        })}

        <TransactionWindowNotice
          open={Boolean(pendingErase)}
          mode="confirm"
          item={pendingErase}
          onClose={() => {
            if (isErasing) return;
            setPendingErase(null);
            setEraseError('');
          }}
          onErase={handleErase}
          isDeleting={isErasing}
          error={eraseError}
        />
      </div>
    </section>
  );
}
