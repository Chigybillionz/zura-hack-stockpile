import { useState, useEffect } from 'react';
import {
  getTransactions,
  deleteTransaction,
  deleteRecentCashSales,
} from './services/transactionService';
import { getUserProfile } from './services/authService';
import {
  calculateFinancials,
  classifyTransaction,
  filterTodayTransactions,
} from './services/financialEngine';
import { useNavigate, useLocation } from 'react-router-dom';
import TransactionWindowNotice from './components/transactions/TransactionWindowNotice';
import { LanguageProvider, resolveUserLanguage } from './i18n/LanguageContext';
import { AppRoutes } from './routes';
import { PATHS } from './paths';
import './App.css';

function App() {
  const navigate = useNavigate();
  const location = useLocation();

  // User Onboarding Details
  const [businessName, setBusinessName] = useState(
    () => localStorage.getItem('businessName') || '',
  );
  const [email, setEmail] = useState(() => localStorage.getItem('email') || '');
  const [profilePicture, setProfilePicture] = useState(
    () => localStorage.getItem('profilePicture') || '',
  );
  const [locationStr, setLocationStr] = useState(() => localStorage.getItem('location') || '');
  const [businessType, setBusinessType] = useState(
    () => localStorage.getItem('businessType') || 'Retail',
  );
  const [, setIsNewUser] = useState(true);

  // Financial States
  const [balance, setBalance] = useState(0);
  const [moneyIn, setMoneyIn] = useState(0);
  const [moneyOut, setMoneyOut] = useState(0);
  const [transactionsList, setTransactionsList] = useState([]);
  const [transactionsRefreshKey, setTransactionsRefreshKey] = useState(0);
  const [savedTransactionEntry, setSavedTransactionEntry] = useState(null);
  const [isErasingSavedTransaction, setIsErasingSavedTransaction] = useState(false);
  const [savedTransactionError, setSavedTransactionError] = useState('');

  // Audited Financial Engine States
  const [netProfit, setNetProfit] = useState(0);
  const [salesRevenue, setSalesRevenue] = useState(0);
  const [totalCogs, setTotalCogs] = useState(0);
  const [operatingExpenses, setOperatingExpenses] = useState(0);
  const [netCashFlow, setNetCashFlow] = useState(0);

  // Listen for location changes dispatched across components or storage
  useEffect(() => {
    const handleLocationUpdate = (e) => {
      const newLoc = e.detail !== undefined ? e.detail : localStorage.getItem('location');
      setLocationStr(newLoc || '');
    };
    window.addEventListener('storeLocationChanged', handleLocationUpdate);
    window.addEventListener('storage', handleLocationUpdate);
    return () => {
      window.removeEventListener('storeLocationChanged', handleLocationUpdate);
      window.removeEventListener('storage', handleLocationUpdate);
    };
  }, []);

  // Fetch transactions and profile on load
  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return; // Wait until logged in

        const email = localStorage.getItem('email');
        if (email) {
          try {
            const profileRes = await getUserProfile(email);
            if (profileRes && profileRes.user) {
              const u = profileRes.user;
              localStorage.setItem('businessName', u.businessName || '');
              localStorage.setItem('email', u.email || '');
              localStorage.setItem('profilePicture', u.profilePicture || '');
              localStorage.setItem('location', u.location || '');
              localStorage.setItem('businessType', u.businessType || 'Retail');
              localStorage.setItem('category', u.category || 'Dry Goods');
              localStorage.setItem('hasPin', u.hasPin ? 'true' : 'false');
              // Always apply the account language. English is the default, so a
              // leftover choice from another user on this device gets replaced.
              const accountLanguage = resolveUserLanguage(u.language);
              localStorage.setItem('appLanguage', accountLanguage);
              window.dispatchEvent(
                new CustomEvent('appLanguageChanged', { detail: accountLanguage }),
              );
              setBusinessName(u.businessName || '');
              setEmail(u.email || '');
              setProfilePicture(u.profilePicture || '');
              setLocationStr(u.location || '');
              setBusinessType(u.businessType || 'Retail');
            }
          } catch (profileError) {
            console.error('Failed to load profile:', profileError);
          }
        }

        const data = await getTransactions();

        let calcBalance = 0;
        let calcMoneyIn = 0;
        let calcMoneyOut = 0;

        const formattedTxs = data.map((tx) => {
          const isIncome = tx.type === 'Income';
          const isCreditRecovery = Boolean(
            tx.isCreditRecovery ||
            tx.category === 'Credit Repayment' ||
            tx.source?.includes('Credit Payment'),
          );
          const amountNum = Number(tx.amount);

          if (isCreditRecovery) {
            // Debt Recovery: directly offsets Money Out, restores Balance, does NOT inflate Money In
            calcMoneyOut = Math.max(0, calcMoneyOut - amountNum);
            calcBalance += amountNum;
          } else if (isIncome) {
            calcMoneyIn += amountNum;
            calcBalance += amountNum;
          } else {
            calcMoneyOut += amountNum;
            calcBalance -= amountNum;
          }

          let badgeType = isIncome ? 'credit' : 'debit';
          let icon = isIncome ? 'bag' : 'bolt';
          let iconBg = isIncome ? 'bg-green-100' : 'bg-red-100';
          let iconColor = isIncome ? 'text-green-800' : 'text-red-600';
          let isPositive = isIncome;

          if (isCreditRecovery) {
            badgeType = 'recovery';
            icon = 'receipt';
            iconBg = 'bg-emerald-100';
            iconColor = 'text-emerald-800';
            isPositive = true;
          }

          return {
            id: tx._id,
            type: badgeType,
            icon: icon,
            title: tx.description,
            meta:
              new Date(tx.date).toLocaleDateString() +
              ' ' +
              new Date(tx.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            amount: `${isPositive ? '+' : '-'}\u20A6${amountNum.toLocaleString()}`,
            isPositive: isPositive,
            isCreditRecovery: isCreditRecovery,
            iconBg: iconBg,
            iconColor: iconColor,
            rawDate: new Date(tx.date),
            createdAt: tx.createdAt,
            financialClass: classifyTransaction(tx),
            relatedCreditId: tx.relatedCreditId,
          };
        });

        setTransactionsList(formattedTxs);
        setBalance(calcBalance);
        setMoneyIn(calcMoneyIn);
        setMoneyOut(calcMoneyOut);

        // Calculate audited financial engine metrics for today
        const todayTxs = filterTodayTransactions(data);
        const audited = calculateFinancials(todayTxs, { previousCashBalance: 0 });
        setNetProfit(audited.netProfit);
        setSalesRevenue(audited.salesRevenue);
        setTotalCogs(audited.totalCogs);
        setOperatingExpenses(audited.operatingExpenses);
        setNetCashFlow(audited.netCashFlow);
      } catch (error) {
        console.error('Failed to load transactions:', error);
      }
    };

    fetchData();
  }, [location.pathname, transactionsRefreshKey]);

  // Erase a wrongly recorded entry (backend locks this to the first 24 hours)
  const handleDeleteTransaction = async (transactionId) => {
    await deleteTransaction(transactionId);
    setTransactionsRefreshKey((key) => key + 1);
  };

  const handleDeleteRecentCashSales = async () => {
    const result = await deleteRecentCashSales();
    setTransactionsRefreshKey((key) => key + 1);
    return result;
  };

  const handleTransactionSaved = (entry) => {
    setSavedTransactionEntry(entry);
    setSavedTransactionError('');
    navigate(PATHS.home, { replace: true });
  };

  const handleEraseSavedTransaction = async () => {
    if (!savedTransactionEntry || isErasingSavedTransaction) return;

    setIsErasingSavedTransaction(true);
    setSavedTransactionError('');
    try {
      await deleteTransaction(savedTransactionEntry.id);
      setSavedTransactionEntry(null);
      setTransactionsRefreshKey((key) => key + 1);
    } catch (error) {
      setSavedTransactionError(error.message || 'Could not erase this entry. Please try again.');
    } finally {
      setIsErasingSavedTransaction(false);
    }
  };

  // Components that erase or add an entry ask the shell to reload balances
  useEffect(() => {
    const reloadLedger = () => setTransactionsRefreshKey((key) => key + 1);
    window.addEventListener('transactionUpdated', reloadLedger);
    return () => window.removeEventListener('transactionUpdated', reloadLedger);
  }, []);

  // Inactivity Auto-Logout (5 minutes)
  useEffect(() => {
    let inactivityTimer;

    const handleLogout = () => {
      localStorage.removeItem('token');
      localStorage.removeItem('businessName');
      localStorage.removeItem('email');
      localStorage.removeItem('hasPin');
      localStorage.removeItem('profilePicture');
      localStorage.removeItem('location');
      localStorage.removeItem('businessType');
      // Redirect to login if they time out
      window.location.href = '/login';
    };

    const resetTimer = () => {
      clearTimeout(inactivityTimer);
      // Only set the auto-logout timer if a user is logged in
      if (localStorage.getItem('token')) {
        inactivityTimer = setTimeout(handleLogout, 5 * 60 * 1000); // 5 minutes
      }
    };

    // Start timer on mount
    resetTimer();

    const activityEvents = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart'];

    // Reset timer whenever user interacts with the app
    activityEvents.forEach((event) => {
      window.addEventListener(event, resetTimer);
    });

    return () => {
      clearTimeout(inactivityTimer);
      activityEvents.forEach((event) => {
        window.removeEventListener(event, resetTimer);
      });
    };
  }, [location.pathname]);

  // Navigate by page id (keeps the existing onNavigate("id") API across the app).
  const handleNavigate = (page, state, navigationOptions = {}) => {
    if (!page) return;
    const options = { state, ...navigationOptions };
    if (page.startsWith('credit/')) {
      navigate(`/${page}`, options);
    } else if (PATHS[page]) {
      navigate(PATHS[page], options);
    } else if (page.startsWith('/')) {
      navigate(page, options);
    } else {
      navigate('/home', options);
    }
  };

  // "Back" uses context-aware navigation:
  // 1. If explicit previous route context is passed via location.state?.from, return there.
  // 2. If browser/in-app history exists (SPA history index > 0), navigate(-1).
  // 3. Otherwise fall back safely to the specified fallback route (defaulting to "profile" or "home").
  const handleBack = (fallback = 'home') => {
    const from = location.state?.from;
    const hasInAppHistory =
      window.history.state &&
      typeof window.history.state.idx === 'number' &&
      window.history.state.idx > 0;

    if (from && PATHS[from]) {
      if (hasInAppHistory) {
        navigate(-1);
      } else {
        navigate(PATHS[from]);
      }
      return;
    }

    if (hasInAppHistory) {
      navigate(-1);
    } else {
      navigate(PATHS[fallback] ?? '/home');
    }
  };

  return (
    <LanguageProvider>
      <AppRoutes
        location={location}
        handleNavigate={handleNavigate}
        email={email}
        setEmail={setEmail}
        businessName={businessName}
        setBusinessName={setBusinessName}
        setIsNewUser={setIsNewUser}
        setProfilePicture={setProfilePicture}
        setLocationStr={setLocationStr}
        setBusinessType={setBusinessType}
        balance={balance}
        moneyIn={moneyIn}
        moneyOut={moneyOut}
        netProfit={netProfit}
        salesRevenue={salesRevenue}
        totalCogs={totalCogs}
        operatingExpenses={operatingExpenses}
        netCashFlow={netCashFlow}
        transactionsList={transactionsList}
        setBalance={setBalance}
        setMoneyIn={setMoneyIn}
        setMoneyOut={setMoneyOut}
        setTransactionsList={setTransactionsList}
        handleTransactionSaved={handleTransactionSaved}
        handleBack={handleBack}
        profilePicture={profilePicture}
        locationStr={locationStr}
        businessType={businessType}
        handleDeleteTransaction={handleDeleteTransaction}
        handleDeleteRecentCashSales={handleDeleteRecentCashSales}
      />
      <TransactionWindowNotice
        open={Boolean(savedTransactionEntry)}
        mode="saved"
        item={savedTransactionEntry}
        onClose={() => {
          if (!isErasingSavedTransaction) setSavedTransactionEntry(null);
        }}
        onErase={handleEraseSavedTransaction}
        isDeleting={isErasingSavedTransaction}
        error={savedTransactionError}
      />
    </LanguageProvider>
  );
}

export default App;
