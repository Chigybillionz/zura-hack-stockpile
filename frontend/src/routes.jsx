import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { PATHS } from './paths';
import AppShell from './components/layout/AppShell';

const LandingPage = lazy(() => import('./components/landing_page/LandingPage'));
const FeaturesPage = lazy(() => import('./components/landing_page/FeaturesPage'));
const HowItWorksPage = lazy(() => import('./components/landing_page/HowItWorksPage'));
const PricingPage = lazy(() => import('./components/landing_page/PricingPage'));
const Login = lazy(() => import('./components/Login'));
const Signup = lazy(() => import('./components/Signup'));
const Homepage = lazy(() => import('./components/home/Homepage'));
const Listening = lazy(() => import('./components/pulse/Listening'));
const PulseTradePin = lazy(() => import('./components/pulse/PulseTradePin'));
const ForgotPin = lazy(() => import('./components/pulse/ForgotPin'));
const ForgotPassword = lazy(() => import('./components/ForgotPassword'));
const Analysing = lazy(() => import('./components/pulse/Analysing'));
const History = lazy(() => import('./components/History'));
const Credit = lazy(() => import('./components/Credit'));
const SavingsPlan = lazy(() => import('./components/savings/SavingsPlan'));
const WeeklyPulse = lazy(() => import('./components/pulse/WeeklyPulse'));
const VoiceCoach = lazy(() => import('./components/coach/VoiceCoach'));
const Profile = lazy(() => import('./components/Profile'));
const StoreProfile = lazy(() => import('./components/StoreProfile'));
const Email = lazy(() => import('./components/Email'));
const MarketCategory = lazy(() => import('./components/MarketCategory'));
const LanguageSetting = lazy(() => import('./components/LanguageSetting'));
const ContactSupport = lazy(() => import('./components/ContactSupport'));
const Faqs = lazy(() => import('./components/Faqs'));
const DebtorProfile = lazy(() => import('./components/DebtorProfile'));
const Logout = lazy(() => import('./components/Logout'));
const PrivacyPolicy = lazy(() => import('./components/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./components/TermsOfService'));
const DeleteData = lazy(() => import('./components/DeleteData'));
const DataPortability = lazy(() => import('./components/DataPortability'));
const Ledger = lazy(() => import('./components/Ledger'));
const AIConfirmation = lazy(() => import('./components/AIConfirmation'));

// Single source of truth: page id (used everywhere as onNavigate("id")) -> URL path.

// Auth guard wrapper to protect internal application routes.
// Defined at module scope so its identity is stable across App renders;
// recreating it inside App remounted the matched route on every state change.
function RequireAuth({ children, from }) {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" state={{ from }} replace />;
  }
  return children;
}

// Redirect authenticated users away from public auth routes (/login, /signup) to /home
function PublicOnlyRoute({ children }) {
  const token = localStorage.getItem('token');
  if (token) {
    return <Navigate to="/home" replace />;
  }
  return children;
}

// Root route handler: if already logged in, redirect directly to /home unless ?landing=true is explicitly requested
function RootLandingRoute({ search, onNavigate }) {
  const token = localStorage.getItem('token');
  const searchParams = new URLSearchParams(search);
  const forceLanding = searchParams.get('landing') === 'true';

  if (token && !forceLanding) {
    return <Navigate to="/home" replace />;
  }
  return <LandingPage onNavigate={onNavigate} />;
}

export function AppRoutes({
  location,
  handleNavigate,
  email,
  setEmail,
  businessName,
  setBusinessName,
  setIsNewUser,
  setProfilePicture,
  setLocationStr,
  setBusinessType,
  balance,
  moneyIn,
  moneyOut,
  netProfit,
  salesRevenue,
  totalCogs,
  operatingExpenses,
  netCashFlow,
  transactionsList,
  setBalance,
  setMoneyIn,
  setMoneyOut,
  setTransactionsList,
  handleTransactionSaved,
  handleBack,
  profilePicture,
  locationStr,
  businessType,
  handleDeleteTransaction,
  handleDeleteRecentCashSales,
}) {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route
          path={PATHS.landing}
          element={<RootLandingRoute search={location.search} onNavigate={handleNavigate} />}
        />
        <Route path={PATHS.landing_page} element={<LandingPage onNavigate={handleNavigate} />} />
        <Route path={PATHS.features} element={<FeaturesPage onNavigate={handleNavigate} />} />
        <Route
          path={PATHS['how-it-works']}
          element={<HowItWorksPage onNavigate={handleNavigate} />}
        />
        <Route path={PATHS.pricing} element={<PricingPage onNavigate={handleNavigate} />} />
        <Route
          path={PATHS.login}
          element={
            <PublicOnlyRoute>
              <Login
                onNavigate={handleNavigate}
                email={email}
                setEmail={setEmail}
                setIsNewUser={setIsNewUser}
                setBusinessName={setBusinessName}
                setProfilePicture={setProfilePicture}
                setLocationStr={setLocationStr}
                setBusinessType={setBusinessType}
              />
            </PublicOnlyRoute>
          }
        />
        <Route
          path={PATHS.signup}
          element={
            <PublicOnlyRoute>
              <Signup
                onNavigate={handleNavigate}
                businessName={businessName}
                setBusinessName={setBusinessName}
                email={email}
                setEmail={setEmail}
                setIsNewUser={setIsNewUser}
                setProfilePicture={setProfilePicture}
              />
            </PublicOnlyRoute>
          }
        />
        <Route
          path={PATHS.ledger}
          element={
            <RequireAuth from={location.pathname}>
              <Ledger onNavigate={handleNavigate} email={email} />
            </RequireAuth>
          }
        />
        <Route
          path={PATHS.home}
          element={
            <RequireAuth from={location.pathname}>
              <Homepage
                onNavigate={handleNavigate}
                businessName={businessName}
                email={email}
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
                onDeleteTransaction={handleDeleteTransaction}
              />
            </RequireAuth>
          }
        />
        <Route
          path={PATHS.listeng}
          element={
            <RequireAuth from={location.pathname}>
              <AppShell
                active="pulse"
                onNavigate={handleNavigate}
                businessName={businessName}
                title="Stockpile"
                subtitle="Record a trade update for analysis"
              >
                <Listening onNavigate={handleNavigate} businessName={businessName} />
              </AppShell>
            </RequireAuth>
          }
        />
        <Route
          path={PATHS.analysing}
          element={
            <RequireAuth from={location.pathname}>
              <AppShell
                active="pulse"
                onNavigate={handleNavigate}
                businessName={businessName}
                title="Stockpile"
                subtitle="Sorting your voice note into ledger details"
              >
                <Analysing onNavigate={handleNavigate} businessName={businessName} />
              </AppShell>
            </RequireAuth>
          }
        />
        <Route
          path={PATHS.ai_confirmation}
          element={
            <RequireAuth from={location.pathname}>
              <AIConfirmation onNavigate={handleNavigate} />
            </RequireAuth>
          }
        />
        <Route
          path={PATHS.pulse_trade_pin}
          element={
            <RequireAuth from={location.pathname}>
              <PulseTradePin
                onNavigate={handleNavigate}
                onBack={() => {
                  if (location.state?.transactionData) {
                    handleNavigate(
                      'ai_confirmation',
                      {
                        ...location.state.confirmationState,
                        transactionData: location.state.transactionData,
                      },
                      { replace: true },
                    );
                    return;
                  }

                  handleBack(
                    location.state?.pinMode === 'change' || location.state?.from === 'profile'
                      ? 'profile'
                      : 'ai_confirmation',
                  );
                }}
                businessName={businessName}
                email={email}
                setBalance={setBalance}
                setMoneyIn={setMoneyIn}
                setMoneyOut={setMoneyOut}
                setTransactionsList={setTransactionsList}
                onTransactionSaved={handleTransactionSaved}
              />
            </RequireAuth>
          }
        />
        <Route
          path={PATHS.forgot_pin}
          element={
            <ForgotPin
              onNavigate={handleNavigate}
              onBack={() => handleBack('pulse_trade_pin')}
              email={email}
            />
          }
        />
        <Route
          path={PATHS.forgot_password}
          element={<ForgotPassword onNavigate={handleNavigate} email={email} />}
        />
        <Route
          path={PATHS.history}
          element={
            <RequireAuth from={location.pathname}>
              <History
                onNavigate={handleNavigate}
                balance={balance}
                transactionsList={transactionsList}
                businessName={businessName}
                onDeleteTransaction={handleDeleteTransaction}
                onDeleteRecentCashSales={handleDeleteRecentCashSales}
              />
            </RequireAuth>
          }
        />
        <Route
          path={PATHS.credit}
          element={
            <RequireAuth from={location.pathname}>
              <Credit onNavigate={handleNavigate} businessName={businessName} email={email} />
            </RequireAuth>
          }
        />
        <Route
          path="/credit/:id"
          element={
            <RequireAuth from={location.pathname}>
              <DebtorProfile
                onNavigate={handleNavigate}
                businessName={businessName}
                email={email}
              />
            </RequireAuth>
          }
        />
        <Route
          path={PATHS.savings_plan}
          element={
            <RequireAuth from={location.pathname}>
              <SavingsPlan
                onNavigate={handleNavigate}
                businessName={businessName}
                transactionsList={transactionsList}
              />
            </RequireAuth>
          }
        />
        <Route
          path={PATHS.weekly_pulse}
          element={
            <RequireAuth from={location.pathname}>
              <WeeklyPulse
                onNavigate={handleNavigate}
                businessName={businessName}
                initialPeriod={location.state?.period}
              />
            </RequireAuth>
          }
        />
        <Route
          path={PATHS.coach}
          element={
            <RequireAuth from={location.pathname}>
              <VoiceCoach onNavigate={handleNavigate} businessName={businessName} email={email} />
            </RequireAuth>
          }
        />
        <Route
          path={PATHS.profile}
          element={
            <RequireAuth from={location.pathname}>
              <Profile
                onNavigate={handleNavigate}
                businessName={businessName}
                email={email}
                profilePicture={profilePicture}
                locationStr={locationStr}
                setLocationStr={setLocationStr}
              />
            </RequireAuth>
          }
        />
        <Route
          path={PATHS.storeProfile}
          element={
            <RequireAuth from={location.pathname}>
              <StoreProfile
                onNavigate={handleNavigate}
                onBack={() => handleBack('profile')}
                businessName={businessName}
                setBusinessName={setBusinessName}
                email={email}
                profilePicture={profilePicture}
                setProfilePicture={setProfilePicture}
                locationStr={locationStr}
                setLocationStr={setLocationStr}
                businessType={businessType}
                setBusinessType={setBusinessType}
              />
            </RequireAuth>
          }
        />
        <Route
          path={PATHS.email}
          element={
            <RequireAuth from={location.pathname}>
              <Email
                onNavigate={handleNavigate}
                onBack={() => handleBack('profile')}
                email={email}
                setEmail={setEmail}
              />
            </RequireAuth>
          }
        />
        <Route
          path={PATHS.market_category}
          element={
            <RequireAuth from={location.pathname}>
              <MarketCategory
                onNavigate={handleNavigate}
                onBack={() => handleBack('profile')}
                profilePicture={profilePicture}
              />
            </RequireAuth>
          }
        />
        <Route
          path={PATHS.language_setting}
          element={
            <RequireAuth from={location.pathname}>
              <LanguageSetting
                onNavigate={handleNavigate}
                onBack={() => handleBack('profile')}
                businessName={businessName}
              />
            </RequireAuth>
          }
        />
        <Route
          path={PATHS.contact_support}
          element={
            <ContactSupport
              onNavigate={handleNavigate}
              onBack={() => handleBack(location.state?.from || 'profile')}
              businessName={businessName}
            />
          }
        />
        <Route
          path={PATHS.faqs}
          element={
            <Faqs
              onNavigate={handleNavigate}
              onBack={() => handleBack(location.state?.from || 'profile')}
              businessName={businessName}
            />
          }
        />
        <Route
          path={PATHS.privacy_policy}
          element={
            <PrivacyPolicy
              onNavigate={handleNavigate}
              onBack={() => handleBack(location.state?.from || 'profile')}
            />
          }
        />
        <Route
          path={PATHS.terms_of_service}
          element={
            <TermsOfService
              onNavigate={handleNavigate}
              onBack={() => handleBack(location.state?.from || 'profile')}
            />
          }
        />
        <Route
          path={PATHS.delete_data}
          element={
            <RequireAuth from={location.pathname}>
              <DeleteData
                onNavigate={handleNavigate}
                onBack={() => handleBack('privacy_policy')}
                email={email}
              />
            </RequireAuth>
          }
        />
        <Route
          path={PATHS.data_portability}
          element={
            <RequireAuth from={location.pathname}>
              <DataPortability
                onNavigate={handleNavigate}
                onBack={() => handleBack('privacy_policy')}
                profilePicture={profilePicture}
                email={email}
              />
            </RequireAuth>
          }
        />
        <Route
          path={PATHS.logout}
          element={
            <RequireAuth from={location.pathname}>
              <Logout
                onNavigate={handleNavigate}
                onBack={() => handleBack(location.state?.from || 'profile')}
              />
            </RequireAuth>
          }
        />

        {/* Direct profile settings URL aliases */}
        <Route
          path="/profile/store"
          element={<Navigate to={PATHS.storeProfile} replace state={{ from: 'profile' }} />}
        />
        <Route
          path="/profile/alerts"
          element={<Navigate to={PATHS.profile} replace state={{ from: 'profile' }} />}
        />
        <Route
          path="/profile/inventory"
          element={<Navigate to={PATHS.profile} replace state={{ from: 'profile' }} />}
        />
        <Route
          path="/profile/inventory-alerts"
          element={<Navigate to={PATHS.profile} replace state={{ from: 'profile' }} />}
        />
        <Route
          path="/profile/category"
          element={<Navigate to={PATHS.market_category} replace state={{ from: 'profile' }} />}
        />
        <Route
          path="/profile/market-category"
          element={<Navigate to={PATHS.market_category} replace state={{ from: 'profile' }} />}
        />
        <Route
          path="/profile/language"
          element={<Navigate to={PATHS.language_setting} replace state={{ from: 'profile' }} />}
        />
        <Route
          path="/profile/email"
          element={<Navigate to={PATHS.email} replace state={{ from: 'profile' }} />}
        />
        <Route
          path="/profile/security"
          element={
            <Navigate
              to={PATHS.pulse_trade_pin}
              replace
              state={{ pinMode: 'change', from: 'profile' }}
            />
          }
        />
        <Route path="*" element={<Navigate to={PATHS.login} replace />} />
      </Routes>
    </Suspense>
  );
}
