import { useState, useEffect } from "react";
import Header from "./Header";
import BalanceCard from "./BalanceCard";
import MarketPulse from "./MarketPulse";
import TransactionList from "./TransactionList";
import FloatingMic from "./FloatingMic";
import NavigationBar from "./NavigationBar";
import AppShell from "../layout/AppShell";
import useIsDesktop from "../../hooks/useIsDesktop";
import DailyProfitLossCard from "./DailyProfitLossCard";
import DailyInvoiceNotificationBanner from "./DailyInvoiceNotificationBanner";
import DailyClosingInvoiceModal from "./DailyClosingInvoiceModal";
import QuickActionsGrid from "./QuickActionsGrid";
import PrimaryWalletCard from "./PrimaryWalletCard";
import PaymentModal from "./PaymentModal";
import ReceiveModal from "./ReceiveModal";
import HomeServiceDrawer from "./HomeServiceDrawer";

export default function Homepage({
  onNavigate,
  businessName,
  email,
  balance,
  moneyIn,
  moneyOut,
  netProfit = null,
  salesRevenue = null,
  totalCogs = null,
  operatingExpenses = null,
  netCashFlow = null,
  transactionsList = [],
  setBalance,
  setMoneyIn,
  setMoneyOut,
  setTransactionsList,
  onDeleteTransaction,
}) {
  const isDesktop = useIsDesktop();
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showReceiveModal, setShowReceiveModal] = useState(false);
  const [showPulseDrawer, setShowPulseDrawer] = useState(false);

  // Listen for global request to open invoice (e.g. from NotificationBell)
  useEffect(() => {
    const handleOpenInvoiceEvent = () => setShowInvoiceModal(true);
    window.addEventListener("openDailyClosingInvoice", handleOpenInvoiceEvent);
    return () => window.removeEventListener("openDailyClosingInvoice", handleOpenInvoiceEvent);
  }, []);

  // Listen for global request to open payment modal
  useEffect(() => {
    const handleOpenPaymentEvent = () => setShowPaymentModal(true);
    window.addEventListener("openPaymentModal", handleOpenPaymentEvent);
    return () => window.removeEventListener("openPaymentModal", handleOpenPaymentEvent);
  }, []);

  // Real-time optimistic update when payment is confirmed
  const handlePaymentSuccess = (paymentData) => {
    const amt = Number(paymentData.amount) || 0;
    if (setBalance) setBalance((prev) => Math.max(0, (Number(prev) || 0) - amt));
    if (setMoneyOut) setMoneyOut((prev) => (Number(prev) || 0) + amt);
    if (setTransactionsList) {
      const newTx = {
        id: paymentData.receipt?.txId || `tx_${Date.now()}`,
        type: "debit",
        icon: "bolt",
        title: paymentData.description,
        meta:
          new Date().toLocaleDateString() +
          " " +
          new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        amount: `-\u20A6${amt.toLocaleString()}`,
        isPositive: false,
        isCreditRecovery: false,
        iconBg: "bg-red-100",
        iconColor: "text-red-600",
        rawDate: new Date(),
      };
      setTransactionsList((prev) => [newTx, ...(prev || [])]);
    }
    window.dispatchEvent(new CustomEvent("transactionUpdated"));
  };

  return (
    <AppShell
      active="home"
      onNavigate={onNavigate}
      businessName={businessName}
      title={businessName || "My Store"}
      subtitle="Real-time trading insights"
    >
      {/* ── Daily Closing Invoice Modal ── */}
      <DailyClosingInvoiceModal
        isOpen={showInvoiceModal}
        onClose={() => setShowInvoiceModal(false)}
        businessName={businessName}
        moneyIn={moneyIn}
        moneyOut={moneyOut}
        netProfit={netProfit}
        salesRevenue={salesRevenue}
        totalCogs={totalCogs}
        operatingExpenses={operatingExpenses}
        netCashFlow={netCashFlow}
        transactionsList={transactionsList}
      />

      {/* ── Make Payment / Transfer Modal ── */}
      <PaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        currentBalance={balance}
        businessName={businessName}
        email={email}
        onNavigate={onNavigate}
        onPaymentSuccess={handlePaymentSuccess}
      />

      {/* ── Receive Money / Share My Trader Tag Modal ── */}
      <ReceiveModal
        isOpen={showReceiveModal}
        onClose={() => setShowReceiveModal(false)}
        businessName={businessName}
        email={email}
      />

      {/* ── Slide-up Drawer: Audio Pulse Briefing ── */}
      <HomeServiceDrawer
        isOpen={showPulseDrawer}
        onClose={() => setShowPulseDrawer(false)}
        title="Stockpile Audio Pulse"
        subtitle="Daily Voice Advice & Market Summary"
      >
        <div style={{ padding: "16px 20px" }}>
          <MarketPulse
            onNavigate={(target, state) => {
              setShowPulseDrawer(false);
              onNavigate(target, state);
            }}
          />
        </div>
      </HomeServiceDrawer>

      {isDesktop ? (
        /* ── Desktop: wide dashboard grid inside the app shell ── */
        <div className="mp-home">
          <DailyInvoiceNotificationBanner
            moneyIn={moneyIn}
            moneyOut={moneyOut}
            onOpenInvoice={() => setShowInvoiceModal(true)}
          />

          <BalanceCard
            balance={balance}
            moneyIn={moneyIn}
            moneyOut={moneyOut}
            netProfit={netProfit}
            salesRevenue={salesRevenue}
            operatingExpenses={operatingExpenses}
            businessName={businessName}
            email={email}
            onOpenPayment={() => setShowPaymentModal(true)}
            onOpenReceive={() => setShowReceiveModal(true)}
          />

          <div className="mp-home-grid">
            <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
              <DailyProfitLossCard
                moneyIn={moneyIn}
                moneyOut={moneyOut}
                netProfit={netProfit}
                salesRevenue={salesRevenue}
                totalCogs={totalCogs}
                operatingExpenses={operatingExpenses}
                netCashFlow={netCashFlow}
                transactionsList={transactionsList}
                onNavigate={onNavigate}
              />
              <MarketPulse onNavigate={onNavigate} />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
              <TransactionList
                transactionsList={transactionsList}
                onDeleteTransaction={onDeleteTransaction}
              />
            </div>
          </div>

          <FloatingMic onNavigate={onNavigate} variant="desktop" />
        </div>
      ) : (
        /* ── Mobile: Native fluid layout with OPay-style clean hierarchy ── */
        <main className="home-page">
          <Header businessName={businessName} onNavigate={onNavigate} />

          <div className="home-scroll">
            {/* OPay-Style Compact Primary Balance Card */}
            <PrimaryWalletCard
              balance={balance}
              moneyIn={moneyIn}
              moneyOut={moneyOut}
              netProfit={netProfit}
              netCashFlow={netCashFlow}
              transactionsList={transactionsList}
              onOpenPayment={() => setShowPaymentModal(true)}
              onOpenReceive={() => setShowReceiveModal(true)}
            />

            {/* OPay-Style Quick Actions Icon Matrix */}
            <QuickActionsGrid
              onOpenAudioPulse={() => setShowPulseDrawer(true)}
              onOpenDayClose={() => setShowInvoiceModal(true)}
              onNavigate={onNavigate}
            />

            {/* Real-Time Recent Transactions Stream */}
            <TransactionList
              transactionsList={transactionsList}
              onDeleteTransaction={onDeleteTransaction}
            />

            {/* Spacer for floating mic clearance */}
            <div style={{ height: 110 }} />
          </div>

          <div className="mobile-only-nav" style={{ width: "100%", flexShrink: 0 }}>
            <NavigationBar onNavigate={onNavigate} currentPage="home" />
          </div>
        </main>
      )}
    </AppShell>
  );
}
