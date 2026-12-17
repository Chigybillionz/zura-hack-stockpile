import { useState } from 'react';
import { X, Copy, Check, Share2, ShieldCheck, Sparkles, QrCode } from 'lucide-react';
import useIsDesktop from '../../hooks/useIsDesktop';

export default function ReceiveModal({ isOpen, onClose, businessName = 'My Shop', email = '' }) {
  const isDesktop = useIsDesktop(768);
  const [copiedTag, setCopiedTag] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);

  if (!isOpen) return null;

  const rawName = businessName || email?.split('@')[0] || 'trader';
  const storeTag =
    '@' +
    rawName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');

  const handleCopyTag = () => {
    navigator.clipboard.writeText(storeTag);
    setCopiedTag(true);
    setTimeout(() => setCopiedTag(false), 2200);
  };

  const handleCopyAll = () => {
    const text = `🏪 Store Name: ${businessName || 'My Store'}
🏷️ Stockpile Trader Tag: ${storeTag}
📧 Email: ${email || 'Not set'}

You can pay me or send credit repayments directly on Stockpile! Just enter my tag ${storeTag} or email in the 'Pay / Transfer to another Stockpile trader' modal.`;
    navigator.clipboard.writeText(text);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2200);
  };

  const handleShareWhatsApp = () => {
    const message = encodeURIComponent(
      `🏪 *Pay or Repay ${businessName || 'My Shop'} on Stockpile*\n\n` +
        `You can pay me or send credit repayments directly on Stockpile using my Stockpile Trader Tag:\n\n` +
        `🏷️ *Tag:* ${storeTag}\n` +
        `📧 *Email:* ${email || 'Registered Merchant'}\n\n` +
        `Simply open Stockpile, tap *Pay / Transfer*, choose *Stockpile Trader Tag*, and enter *${storeTag}* to send payment instantly!`,
    );
    window.open(`https://wa.me/?text=${message}`, '_blank');
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(10, 20, 15, 0.78)',
        backdropFilter: 'blur(8px)',
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isDesktop ? '24px' : '16px',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: isDesktop ? 480 : 420,
          background: '#ffffff',
          borderRadius: 24,
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.45)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            background: 'linear-gradient(135deg, #052e1d 0%, #064e3b 100%)',
            color: '#ffffff',
            padding: '20px 24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid rgba(52, 211, 153, 0.2)',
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
                border: '1px solid rgba(255, 255, 255, 0.18)',
              }}
            >
              <QrCode size={20} color="#6ee7b7" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, letterSpacing: '-0.2px' }}>
                Receive Payment & Repayment
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: 11.5, color: '#a7f3d0', fontWeight: 500 }}>
                Your unique Stockpile merchant payment ID
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              background: 'rgba(255, 255, 255, 0.12)',
              border: 'none',
              borderRadius: '50%',
              width: 32,
              height: 32,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#e2e8f0',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Main Card */}
          <div
            style={{
              background: 'linear-gradient(145deg, #f0fdf4 0%, #ecfdf5 100%)',
              border: '1.5px solid #a7f3d0',
              borderRadius: 20,
              padding: '22px 20px',
              textAlign: 'center',
              position: 'relative',
            }}
          >
            {/* Verified Badge */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                background: '#065f46',
                color: '#ffffff',
                padding: '3px 10px',
                borderRadius: 16,
                fontSize: 10.5,
                fontWeight: 800,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                marginBottom: 10,
              }}
            >
              <ShieldCheck size={13} color="#6ee7b7" />
              <span>Verified Merchant</span>
            </div>

            {/* Store Name */}
            <div
              style={{ fontSize: 20, fontWeight: 900, color: '#064e3b', letterSpacing: '-0.3px' }}
            >
              {businessName || 'My Store'}
            </div>

            {email && (
              <div style={{ fontSize: 12, color: '#047857', marginTop: 2, fontWeight: 600 }}>
                {email}
              </div>
            )}

            {/* Big Trader Tag Pill */}
            <div
              onClick={handleCopyTag}
              style={{
                background: '#ffffff',
                border: '2px dashed #059669',
                borderRadius: 16,
                padding: '12px 18px',
                margin: '16px auto 0 auto',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(5, 150, 105, 0.08)',
                transition: 'transform 0.12s ease',
              }}
              onMouseDown={(e) => (e.currentTarget.style.transform = 'scale(0.97)')}
              onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
            >
              <span
                style={{
                  fontSize: 19,
                  fontWeight: 900,
                  color: '#064e3b',
                  fontFamily: 'monospace',
                  letterSpacing: '-0.5px',
                }}
              >
                {storeTag}
              </span>
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  background: copiedTag ? '#10b981' : '#f1f5f9',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: copiedTag ? '#ffffff' : '#065f46',
                  transition: 'all 0.15s ease',
                }}
              >
                {copiedTag ? <Check size={15} /> : <Copy size={15} />}
              </div>
            </div>

            <div style={{ fontSize: 11, color: '#059669', marginTop: 8, fontWeight: 700 }}>
              {copiedTag ? '✓ Tag Copied to Clipboard!' : 'Tap above to copy tag'}
            </div>
          </div>

          {/* How It Works Guidance */}
          <div
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 14,
              padding: '12px 14px',
              fontSize: 12,
              color: '#475569',
              lineHeight: 1.5,
            }}
          >
            <div
              style={{
                fontWeight: 800,
                color: '#0f172a',
                marginBottom: 3,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Sparkles size={14} color="#059669" />
              How Other Merchants Pay You:
            </div>
            Other merchants simply open <strong>Pay / Transfer</strong>, choose{' '}
            <strong>Stockpile Trader Tag</strong>, and enter your tag <strong>{storeTag}</strong> or
            your email. The payment reflects instantly in your live shop cash!
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
            <button
              type="button"
              onClick={handleShareWhatsApp}
              style={{
                width: '100%',
                padding: '13px',
                borderRadius: 14,
                background: '#25D366',
                color: '#ffffff',
                border: 'none',
                fontSize: 13.5,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(37, 211, 102, 0.25)',
              }}
            >
              <Share2 size={16} />
              <span>Share Tag via WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={handleCopyAll}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: 14,
                background: '#f1f5f9',
                color: '#0f172a',
                border: '1px solid #cbd5e1',
                fontSize: 13,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                cursor: 'pointer',
              }}
            >
              {copiedAll ? <Check size={16} color="#10b981" /> : <Copy size={16} />}
              <span>{copiedAll ? 'Payment Details Copied!' : 'Copy Full Payment Details'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
