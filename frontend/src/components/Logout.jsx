import { useState } from 'react';
import { useLanguage, STORAGE_KEY as LANGUAGE_STORAGE_KEY } from '../i18n/LanguageContext';

function BackIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 12H5M12 5l-7 7 7 7" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 7V5a1 1 0 0 0-1-1H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1v-2" />
      <path d="M10 12h11m0 0-3.5-3.5M21 12l-3.5 3.5" />
    </svg>
  );
}

export default function Logout({ onNavigate, onBack }) {
  const { t } = useLanguage();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const goBack = () => (onBack ? onBack() : onNavigate && onNavigate('profile'));

  const email = localStorage.getItem('email') || '';
  const storeName = localStorage.getItem('businessName') || '';
  const initial = (storeName || email || 'S').trim().charAt(0);

  const handleConfirm = async () => {
    setIsLoggingOut(true);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    [
      'token',
      'businessName',
      'email',
      'location',
      'businessType',
      'profilePicture',
      'category',
    ].forEach((key) => localStorage.removeItem(key));
    // Back to the English default for the next person on this device.
    localStorage.removeItem(LANGUAGE_STORAGE_KEY);
    window.location.href = '/';
  };

  return (
    <div className="logout-page">
      <div className="logout-shell">
        <header className="logout-topbar">
          <button
            className="logout-back"
            type="button"
            aria-label={t('common_back', 'Go back')}
            onClick={goBack}
          >
            <BackIcon />
          </button>

          <span className="logout-wordmark">Stockpile</span>

          <span className="logout-topspacer" aria-hidden="true" />
        </header>

        <main className="logout-content">
          <section className="logout-card" aria-labelledby="logout-title">
            <div className="logout-card-head">
              <span className="logout-badge" aria-hidden="true">
                <LogoutIcon />
              </span>
              <div>
                <p className="logout-eyebrow">{t('menu_account', 'Account')}</p>
                <h1 className="logout-title" id="logout-title">
                  {t('logout_confirm_title', 'Are you sure you want to log out?')}
                </h1>
              </div>
            </div>

            <p className="logout-copy">
              {t(
                'logout_confirm_desc',
                'Logging out will end your current trading session. Make sure all your trades are confirmed.',
              )}
            </p>

            {(storeName || email) && (
              <div className="logout-account">
                <span className="logout-account-avatar" aria-hidden="true">
                  {initial}
                </span>
                <span className="logout-account-copy">
                  <strong>{storeName || t('common_my_store', 'My store')}</strong>
                  {email && <small>{email}</small>}
                </span>
              </div>
            )}

            <ul className="logout-notes">
              <li>
                {t('logout_note_records', 'Your sales, stock and debtor records stay saved.')}
              </li>
              <li>
                {t(
                  'logout_note_return',
                  'You can sign back in anytime with your email and password.',
                )}
              </li>
            </ul>

            <div className="logout-actions">
              <button
                className="logout-confirm"
                type="button"
                onClick={handleConfirm}
                disabled={isLoggingOut}
              >
                {isLoggingOut
                  ? t('logout_logging_out', 'Logging out...')
                  : t('logout_btn', 'Yes, Log Out')}
              </button>
              <button
                className="logout-cancel"
                type="button"
                onClick={goBack}
                disabled={isLoggingOut}
              >
                {t('logout_cancel', 'No, Stay Logged In')}
              </button>
            </div>
          </section>
        </main>
      </div>

      {isLoggingOut && (
        <div className="logout-overlay" role="status" aria-live="polite">
          <span className="logout-spinner" aria-hidden="true" />
          <p>{t('logout_logging_out', 'Logging out...')}</p>
          <style>{`@keyframes logoutSpin { to { transform: rotate(360deg); } }`}</style>
        </div>
      )}
    </div>
  );
}
