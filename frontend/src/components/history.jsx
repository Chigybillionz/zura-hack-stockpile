import { useState, useMemo } from "react";
import { Trash2 } from "lucide-react";
import AppShell from "./layout/AppShell";
import Header from "./home/Header";
import NavigationBar from "./home/NavigationBar";
import TransactionWindowNotice from "./transactions/TransactionWindowNotice";
import { canEraseTransaction } from "./transactions/transactionWindow";
import { useLanguage } from "../i18n/LanguageContext";

function ItemIcon({ icon }) {
  const paths = {
    bag: (
      <>
        <path d="M10 13h12v10H10V13Z" />
        <path d="M13 13v-2a3 3 0 0 1 6 0v2" />
      </>
    ),
    truck: (
      <>
        <path d="M6 11h12v8H6z" />
        <path d="M18 14h4l2 3v2h-6z" />
        <circle cx="10" cy="21" r="1.5" />
        <circle cx="20" cy="21" r="1.5" />
      </>
    ),
    receipt: (
      <>
        <path d="M9 6h12v18l-2-1.2-2 1.2-2-1.2-2 1.2-2-1.2L9 24V6Z" />
        <path d="M12 11h6M12 15h6M12 19h4" />
      </>
    ),
    box: (
      <>
        <path d="M8 10h16v13H8z" />
        <path d="M8 10l2-4h12l2 4M12 15h8" />
      </>
    ),
    bolt: <path d="M16 4 8 17h7l-3 9 9-14h-7l2-8Z" />,
  };
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      {paths[icon] || paths.bag}
    </svg>
  );
}

function TransactionCard({ item, t, onErase }) {
  // Extract just the time part for meta, unless it's older than today, then we show date + time
  let displayMeta = item.meta;
  if (item.rawDate) {
    displayMeta = item.rawDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  return (
    <div className="history-card">
      <span className={`history-icon ${item.type}`}>
        <ItemIcon icon={item.icon} />
      </span>
      <span className="history-details">
        <strong>{item.title}</strong>
        <small>{displayMeta}</small>
      </span>
      <span className={`history-money ${item.type}`}>
        <strong>{item.amount}</strong>
        <em>
          {item.type === "recovery" || item.isCreditRecovery
            ? t("hist_debt_recovered", "DEBT RECOVERED")
            : item.type === "credit" || item.type === "income"
            ? t("hist_income", "SALE")
            : t("hist_expense", "EXPENSE")}
        </em>
        {onErase && canEraseTransaction(item) && (
          <button
            type="button"
            className="history-erase"
            onClick={() => onErase(item)}
            title="Erase this entry (available for 24 hours)"
            aria-label={`Erase ${item.title}`}
            style={{
              marginTop: 6,
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              background: "#fef2f2",
              border: "1px solid #fecaca",
              color: "#dc2626",
              borderRadius: 8,
              padding: "3px 7px",
              fontSize: 10.5,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            <Trash2 size={11} />
            <span>Erase</span>
          </button>
        )}
      </span>
    </div>
  );
}

export default function History({
  onNavigate,
  balance,
  transactionsList,
  businessName,
  onDeleteTransaction,
  onDeleteRecentCashSales,
}) {
  const { t } = useLanguage();
  const [activePeriod, setActivePeriod] = useState("today");
  const [pendingErase, setPendingErase] = useState(null);
  const [isErasing, setIsErasing] = useState(false);
  const [eraseError, setEraseError] = useState("");
  const [showBulkSalesConfirm, setShowBulkSalesConfirm] = useState(false);
  const [isBulkErasing, setIsBulkErasing] = useState(false);
  const [bulkSalesError, setBulkSalesError] = useState("");
  const [bulkSalesMessage, setBulkSalesMessage] = useState("");

  const recentCashSales = useMemo(
    () =>
      (transactionsList || []).filter(
        (item) =>
          item.type === "credit" &&
          item.financialClass === "SALES_REVENUE" &&
          !item.relatedCreditId &&
          !item.isCreditRecovery &&
          canEraseTransaction(item)
      ),
    [transactionsList]
  );

  const handleErase = async () => {
    if (!pendingErase || !onDeleteTransaction) return;
    setIsErasing(true);
    setEraseError("");
    try {
      await onDeleteTransaction(pendingErase.id);
      setPendingErase(null);
    } catch (err) {
      setEraseError(err.message || "Could not erase this transaction. Please try again.");
    } finally {
      setIsErasing(false);
    }
  };

  const handleEraseRecentCashSales = async () => {
    if (!onDeleteRecentCashSales || recentCashSales.length === 0 || isBulkErasing) return;
    setIsBulkErasing(true);
    setBulkSalesError("");

    try {
      const result = await onDeleteRecentCashSales();
      const deletedCount = result?.deletedCount;
      if (!Number.isInteger(deletedCount) || deletedCount < 0) {
        throw new Error(t("hist_bulk_cash_sales_error"));
      }
      setShowBulkSalesConfirm(false);
      setBulkSalesMessage(
        deletedCount > 0
          ? t("hist_bulk_cash_sales_success", { count: deletedCount })
          : t("hist_bulk_cash_sales_empty")
      );
    } catch (err) {
      setBulkSalesError(
        err.message || t("hist_bulk_cash_sales_error")
      );
    } finally {
      setIsBulkErasing(false);
    }
  };

  const historyTabs = [
    { key: "today", label: t("hist_tab_today", "Today") },
    { key: "yesterday", label: t("hist_tab_yesterday", "Yesterday") },
    { key: "week", label: t("hist_tab_week", "This Week") },
  ];

  // Group transactions by date
  const groupedTransactions = useMemo(() => {
    const now = new Date();
    // Start of today
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    // Start of yesterday
    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);
    
    // Start of "this week" (we'll define it as the last 7 days excluding today/yesterday)
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfWeek.getDate() - 7);

    const groups = {
      today: [],
      yesterday: [],
      week: [],
      older: []
    };

    if (!transactionsList) return groups;

    transactionsList.forEach((tx) => {
      const txDate = tx.rawDate || new Date();
      
      if (txDate >= startOfToday) {
        groups.today.push(tx);
      } else if (txDate >= startOfYesterday && txDate < startOfToday) {
        groups.yesterday.push(tx);
      } else if (txDate >= startOfWeek && txDate < startOfYesterday) {
        groups.week.push(tx);
      } else {
        groups.older.push(tx);
      }
    });

    return groups;
  }, [transactionsList]);

  const visibleTransactions = groupedTransactions[activePeriod] || [];

  const balanceLabel = {
    today: `${t("home_net_balance", "NET BALANCE")} ${t("hist_tab_today", "TODAY").toUpperCase()}`,
    yesterday: `${t("home_net_balance", "NET BALANCE")} ${t("hist_tab_yesterday", "YESTERDAY").toUpperCase()}`,
    week: `${t("home_net_balance", "NET BALANCE")} ${t("hist_tab_week", "THIS WEEK").toUpperCase()}`,
  }[activePeriod];

  // Calculate balance for the active period
  const periodBalance = visibleTransactions.reduce((acc, curr) => {
    // Strip everything except numbers from amount string, then parse
    const rawNumStr = curr.amount.replace(/[^0-9.-]+/g, "");
    const amountVal = parseFloat(rawNumStr) || 0;
    return curr.isPositive ? acc + amountVal : acc - amountVal;
  }, 0);


  return (
    <AppShell
      active="history"
      onNavigate={onNavigate}
      businessName={businessName}
      title={t("hist_title", "Transaction History")}
      subtitle={t("hist_empty_desc", "Every sale and expense, logged")}
    >
      <main className="history-page">
        <Header businessName={businessName} onNavigate={onNavigate} />
          <div className="history-tabs">
            {historyTabs.map((tab) => (
              <button
                key={tab.key}
                className={activePeriod === tab.key ? "active" : ""}
                type="button"
                onClick={() => setActivePeriod(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <section className="history-balance">
            <span>{balanceLabel}</span>
            <strong>₦{periodBalance.toLocaleString()}.00</strong>
          </section>

          {onDeleteRecentCashSales && recentCashSales.length > 0 && (
            <section
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                margin: "14px 0",
                padding: "14px 16px",
                border: "1px solid #fecaca",
                borderRadius: 16,
                background: "#fff7f7",
              }}
            >
              <div>
                <strong style={{ display: "block", fontSize: 13, color: "#1f2937" }}>
                  {t("hist_bulk_cash_sales_title")}
                </strong>
                <small style={{ color: "#64748b" }}>
                  {t("hist_bulk_cash_sales_count", { count: recentCashSales.length })}
                </small>
              </div>
              <button
                type="button"
                onClick={() => {
                  setBulkSalesError("");
                  setBulkSalesMessage("");
                  setShowBulkSalesConfirm(true);
                }}
                style={{
                  display: "inline-flex",
                  flexShrink: 0,
                  alignItems: "center",
                  gap: 6,
                  padding: "9px 12px",
                  border: "1px solid #fecaca",
                  borderRadius: 10,
                  color: "#b91c1c",
                  background: "#fff",
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                <Trash2 size={14} />
                {t("hist_bulk_cash_sales_button")}
              </button>
            </section>
          )}

          {bulkSalesMessage && (
            <p role="status" style={{ margin: "8px 0", color: "#166534", fontSize: 13 }}>
              {bulkSalesMessage}
            </p>
          )}
          
          {visibleTransactions.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 20px", color: "#888" }}>
              <p>{t("hist_empty_desc", "No sales or expenses recorded for this period.")}</p>
            </div>
          ) : (
            <section className="history-list">
              {visibleTransactions.map((item) => (
                <TransactionCard
                  item={item}
                  key={item.id || item.title}
                  t={t}
                  onErase={(tx) => {
                    setEraseError("");
                    setPendingErase(tx);
                  }}
                />
              ))}
            </section>
          )}

          {activePeriod === "today" && groupedTransactions.yesterday.length > 0 && (
            <>
              <div className="history-divider">
                <span>{t("hist_tab_yesterday", "YESTERDAY").toUpperCase()}</span>
              </div>
              <section className="history-list yesterday">
                {groupedTransactions.yesterday.map((item) => (
                  <TransactionCard
                    item={item}
                    key={item.id || item.title}
                    t={t}
                    onErase={(tx) => {
                      setEraseError("");
                      setPendingErase(tx);
                    }}
                  />
                ))}
              </section>
            </>
          )}
          
          <div style={{ height: "100px" }}></div>
          <NavigationBar onNavigate={onNavigate} currentPage="history" />
      </main>

      <TransactionWindowNotice
        open={Boolean(pendingErase)}
        mode="confirm"
        item={pendingErase}
        onClose={() => {
          if (isErasing) return;
          setPendingErase(null);
          setEraseError("");
        }}
        onErase={handleErase}
        isDeleting={isErasing}
        error={eraseError}
      />

      {showBulkSalesConfirm && (
        <div
          role="presentation"
          onClick={isBulkErasing ? undefined : () => setShowBulkSalesConfirm(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100001,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            background: "rgba(10, 20, 15, 0.78)",
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="bulk-cash-sales-title"
            aria-describedby="bulk-cash-sales-description"
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 420,
              padding: 24,
              borderRadius: 20,
              background: "#fff",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.45)",
            }}
          >
            <h2 id="bulk-cash-sales-title" style={{ margin: "0 0 10px", fontSize: 18 }}>
              {t("hist_bulk_cash_sales_confirm_title", { count: recentCashSales.length })}
            </h2>
            <p id="bulk-cash-sales-description" style={{ color: "#475569", fontSize: 13, lineHeight: 1.55 }}>
              {t("hist_bulk_cash_sales_confirm_desc")}
            </p>
            <p style={{ color: "#b91c1c", fontSize: 12, fontWeight: 700 }}>
              {t("hist_bulk_cash_sales_warning")}
            </p>

            {bulkSalesError && (
              <p role="alert" style={{ color: "#b91c1c", fontSize: 13 }}>
                {bulkSalesError}
              </p>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18 }}>
              <button
                type="button"
                disabled={isBulkErasing}
                onClick={() => setShowBulkSalesConfirm(false)}
                style={{
                  padding: "10px 14px",
                  border: "1px solid #cbd5e1",
                  borderRadius: 10,
                  background: "#fff",
                  cursor: isBulkErasing ? "not-allowed" : "pointer",
                }}
              >
                {t("hist_bulk_cash_sales_cancel")}
              </button>
              <button
                type="button"
                disabled={isBulkErasing || recentCashSales.length === 0}
                onClick={handleEraseRecentCashSales}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "10px 14px",
                  border: "none",
                  borderRadius: 10,
                  color: "#fff",
                  background: isBulkErasing ? "#94a3b8" : "#b91c1c",
                  fontWeight: 800,
                  cursor: isBulkErasing ? "not-allowed" : "pointer",
                }}
              >
                <Trash2 size={14} />
                {isBulkErasing
                  ? t("hist_bulk_cash_sales_erasing")
                  : t("hist_bulk_cash_sales_confirm_button")}
              </button>
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
}
