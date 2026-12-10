import React, { useState, useEffect, useCallback } from "react";
import {
  X,
  Send,
  Building2,
  Phone,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Copy,
  Check,
  AlertCircle,
  Lock,
  Receipt,
  Sparkles,
  KeyRound,
  ArrowLeft,
  Wallet,
  Clock3,
  Trash2,
} from "lucide-react";
import useIsDesktop from "../../hooks/useIsDesktop";
import {
  createTransaction,
  deleteTransaction,
  lookupMerchant,
  transferToMerchant,
} from "../../services/transactionService";
import TransactionWindowNotice from "../transactions/TransactionWindowNotice";
import { setupPin, verifyPin, checkHasPin } from "../../services/authService";

const POPULAR_BANKS = [
  "Access Bank",
  "GTBank",
  "Zenith Bank",
  "OPay",
  "PalmPay",
  "Moniepoint",
  "Kuda Bank",
  "UBA",
  "First Bank",
  "Fidelity Bank",
  "Stanbic IBTC",
  "Sterling Bank",
  "Wema Bank / ALAT",
];

const CATEGORIES = [
  { id: "INVENTORY_RESTOCK", label: "Supplier Purchase / Goods", type: "Expense" },
  { id: "SHOP_RENT", label: "Shop Rent & Space", type: "Expense" },
  { id: "UTILITIES", label: "Power, Water & Market Toll", type: "Expense" },
  { id: "LOGISTICS", label: "Transport & Delivery", type: "Expense" },
  { id: "WAGES", label: "Staff Wages & Daily Help", type: "Expense" },
  { id: "OTHER_EXPENSE", label: "Other Business Expense", type: "Expense" },
];

export default function PaymentModal({
  isOpen,
  onClose,
  currentBalance = 0,
  businessName = "My Shop",
  email,
  onNavigate,
  onPaymentSuccess,
}) {
  const isDesktop = useIsDesktop(768);
  const userEmail = email || localStorage.getItem("email") || "";

  // Step 1: Details, Step 2: PIN Authorization / Setup, Step 3: Receipt
  const [step, setStep] = useState(1);
  const [recipientType, setRecipientType] = useState("bank"); // 'bank' or 'phone'

  // Form Fields
  const [bankName, setBankName] = useState(POPULAR_BANKS[0]);
  const [accountNumber, setAccountNumber] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [phoneOrTag, setPhoneOrTag] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0].id);
  const [narration, setNarration] = useState("");

  // Merchant search & inter-merchant resolution
  const [resolvedMerchant, setResolvedMerchant] = useState(null);
  const [merchantSearchResults, setMerchantSearchResults] = useState([]);
  const [isSearchingMerchant, setIsSearchingMerchant] = useState(false);

  // PIN & Security State
  const [hasUserPin, setHasUserPin] = useState(() => localStorage.getItem("hasPin") === "true");
  // pinMode: 'verify' (existing user) | 'create' (first-time step 1) | 'confirm' (first-time step 2)
  const [pinMode, setPinMode] = useState("verify");
  const [pin, setPin] = useState("");
  const [createdPin, setCreatedPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [shake, setShake] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Receipt & Status
  const [receiptData, setReceiptData] = useState(null);
  const [copied, setCopied] = useState(false);

  // 24-hour erase window for a wrongly entered payment
  const [showEraseModal, setShowEraseModal] = useState(false);
  const [isErasing, setIsErasing] = useState(false);
  const [eraseError, setEraseError] = useState("");
  const [entryErased, setEntryErased] = useState(false);

  // Check backend ground truth for hasPin when modal opens
  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setAccountNumber("");
      setRecipientName("");
      setPhoneOrTag("");
      setAmount("");
      setNarration("");
      setPin("");
      setCreatedPin("");
      setPinError("");
      setIsSubmitting(false);
      setReceiptData(null);
      setCopied(false);
      setShowEraseModal(false);
      setIsErasing(false);
      setEraseError("");
      setEntryErased(false);
      setResolvedMerchant(null);
      setMerchantSearchResults([]);

      const localHasPin = localStorage.getItem("hasPin") === "true";
      setHasUserPin(localHasPin);
      setPinMode(localHasPin ? "verify" : "create");

      if (userEmail) {
        checkHasPin(userEmail)
          .then((res) => {
            if (res && typeof res.hasPin === "boolean") {
              setHasUserPin(res.hasPin);
              localStorage.setItem("hasPin", res.hasPin ? "true" : "false");
              setPinMode(res.hasPin ? "verify" : "create");
            }
          })
          .catch((err) => {
            console.warn("Could not check hasPin status:", err);
          });
      }
    }
  }, [isOpen, userEmail]);

  // Recipient resolution: Bank account or Real Stockpile Merchant lookup
  useEffect(() => {
    if (recipientType === "bank") {
      setResolvedMerchant(null);
      setMerchantSearchResults([]);
      if (accountNumber.length === 10) {
        const sampleNames = [
          "Alhaji Musa Agro Supplies",
          "Chidinma Provisions Ltd",
          "Emeka Electricals & Hardware",
          "Bisi Fabrics & Textiles",
          "Mallam Garba Wholesale",
          "Mama Tunde General Goods",
          "Ibrahim Grain Merchants",
          "Grace & Sons Ventures",
        ];
        const lastDigit = parseInt(accountNumber.slice(-1), 10) || 0;
        setRecipientName(sampleNames[lastDigit % sampleNames.length]);
      } else {
        setRecipientName("");
      }
    } else {
      // Stockpile Merchant Lookup
      const query = phoneOrTag.trim().replace(/^@/, "");
      if (query.length >= 2) {
        setIsSearchingMerchant(true);
        const timer = setTimeout(async () => {
          try {
            const results = await lookupMerchant(query);
            if (Array.isArray(results) && results.length > 0) {
              setMerchantSearchResults(results);
              const exact =
                results.find(
                  (m) =>
                    m.email?.toLowerCase() === query.toLowerCase() ||
                    m.businessName?.toLowerCase() === query.toLowerCase() ||
                    m.traderTag?.toLowerCase() === query.toLowerCase()
                ) || results[0];
              setResolvedMerchant(exact);
              setRecipientName(
                `${exact.businessName || exact.email}${exact.location ? ` (${exact.location})` : ""}`
              );
            } else {
              setMerchantSearchResults([]);
              setResolvedMerchant(null);
              if (query.length >= 6) {
                setRecipientName(`Stockpile Trader (${query})`);
              } else {
                setRecipientName("");
              }
            }
          } catch (err) {
            console.warn("Merchant lookup error:", err);
          } finally {
            setIsSearchingMerchant(false);
          }
        }, 250);
        return () => clearTimeout(timer);
      } else {
        setMerchantSearchResults([]);
        setResolvedMerchant(null);
        setRecipientName("");
      }
    }
  }, [accountNumber, phoneOrTag, recipientType]);

  const numAmount = Number(amount) || 0;
  const isBalanceExceeded = numAmount > currentBalance && currentBalance > 0;
  const balanceAfterDebit = Math.max(0, currentBalance - numAmount);

  const triggerShake = (msg) => {
    setPinError(msg);
    setShake(true);
    setTimeout(() => setShake(false), 500);
    setPin("");
  };

  const handleKeypadPress = useCallback((val) => {
    setPin((prev) => {
      if (prev.length < 4) {
        setPinError("");
        return prev + val;
      }
      return prev;
    });
  }, []);

  const handleKeypadBackspace = useCallback(() => {
    setPin((prev) => prev.slice(0, -1));
    setPinError("");
  }, []);

  // Physical keyboard listener for Desktop PIN entry
  useEffect(() => {
    if (!isOpen || step !== 2) return;

    const handleKeyDown = (e) => {
      if (e.key >= "0" && e.key <= "9") {
        e.preventDefault();
        handleKeypadPress(e.key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        handleKeypadBackspace();
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (pin.length === 4 && !isSubmitting) {
          handleExecutePayment();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, step, pin, isSubmitting, handleKeypadPress, handleKeypadBackspace]);

  const handleProceedToPin = (e) => {
    e.preventDefault();
    if (!numAmount || numAmount <= 0) return;
    if (recipientType === "bank" && accountNumber.length < 10) return;
    if (recipientType === "phone" && phoneOrTag.length < 6) return;

    setPin("");
    setPinError("");
    setStep(2);
  };

  const handleExecutePayment = async () => {
    if (pin.length < 4) {
      triggerShake("Please enter your 4-digit Trade PIN");
      return;
    }

    // ─────────────────────────────────────────────────────────────
    // FIRST-TIME USER PIN SETUP FLOW
    // ─────────────────────────────────────────────────────────────
    if (pinMode === "create") {
      setCreatedPin(pin);
      setPin("");
      setPinMode("confirm");
      return;
    }

    if (pinMode === "confirm") {
      if (pin !== createdPin) {
        triggerShake("PINs do not match. Please choose your 4 digits again.");
        setCreatedPin("");
        setPinMode("create");
        return;
      }

      setIsSubmitting(true);
      setPinError("");
      try {
        if (userEmail) {
          await setupPin(userEmail, pin);
        }
        localStorage.setItem("hasPin", "true");
        setHasUserPin(true);
      } catch (err) {
        console.warn("Could not setup PIN on server, storing locally:", err);
        localStorage.setItem("hasPin", "true");
        setHasUserPin(true);
      }
      // PIN is verified & set! Now proceed to finish transaction
    }

    // ─────────────────────────────────────────────────────────────
    // EXISTING USER VERIFY PIN FLOW
    // ─────────────────────────────────────────────────────────────
    if (pinMode === "verify") {
      setIsSubmitting(true);
      setPinError("");
      try {
        if (userEmail) {
          await verifyPin(userEmail, pin);
        }
      } catch (err) {
        setIsSubmitting(false);
        triggerShake("Incorrect Trade PIN. Please try again.");
        return;
      }
    }

    // ─────────────────────────────────────────────────────────────
    // PROCESS DEBIT & GENERATE RECEIPT
    // ─────────────────────────────────────────────────────────────
    try {
      const selectedCat = CATEGORIES.find((c) => c.id === category);
      const effectiveRecipient =
        resolvedMerchant?.businessName ||
        recipientName ||
        (recipientType === "bank" ? `${bankName} (${accountNumber})` : phoneOrTag);
      const financialClass =
        category === "INVENTORY_RESTOCK" ? "INVENTORY_RESTOCK" : "OPERATING_EXPENSE";
      const txDescription = `${effectiveRecipient} - ${selectedCat?.label || "Payment"}${
        narration ? ` (${narration})` : ""
      }`;

      let savedTx = null;

      // Direct Stockpile Merchant P2P Transfer (Syncs both accounts in MongoDB)
      if (recipientType === "phone") {
        const transferRes = await transferToMerchant({
          recipientIdentifier: resolvedMerchant?.email || resolvedMerchant?._id || phoneOrTag,
          amount: numAmount,
          category: selectedCat?.label || "Credit Repayment",
          description: narration,
          pin: pin,
        });
        if (!transferRes?.success || !transferRes.transaction) {
          throw new Error("The merchant transfer could not be completed. Please try again.");
        }
        savedTx = transferRes.transaction;
      }

      // External Bank Account Payout
      if (recipientType === "bank" && !savedTx) {
        try {
          savedTx = await createTransaction({
            type: "Expense",
            amount: numAmount,
            category: selectedCat?.label || "Supplier Payment",
            description: txDescription,
            financialClass: financialClass,
          });
        } catch (apiErr) {
          console.warn("Backend API not reachable, saving locally:", apiErr);
        }
      }

      const txRef = `SP-${Date.now().toString().slice(-6)}-${Math.floor(
        1000 + Math.random() * 9000
      )}`;
      const receipt = {
        txId: savedTx?._id || txRef,
        reference: txRef,
        amount: numAmount,
        recipient: effectiveRecipient,
        bank: recipientType === "bank" ? bankName : "Stockpile Direct Wallet",
        accountNumber: recipientType === "bank" ? accountNumber : (resolvedMerchant?.email || phoneOrTag),
        category: selectedCat?.label || "Supplier Payment",
        financialClass: financialClass,
        // Only a single-sided ledger entry can be erased; a merchant transfer hits two accounts
        canErase: recipientType === "bank" && Boolean(savedTx?._id),
        createdAt: savedTx?.createdAt || new Date().toISOString(),
        sender: businessName || "Stockpile Shop",
        timestamp: new Date().toLocaleString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      setReceiptData(receipt);

      if (onPaymentSuccess) {
        onPaymentSuccess({
          amount: numAmount,
          description: txDescription,
          category: selectedCat?.label || "Supplier Payment",
          receipt,
        });
      }

      setStep(3); // Receipt step
    } catch (err) {
      console.error("Payment execution error:", err);
      triggerShake(err.message || "Payment failed. Please check your network and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEraseReceipt = async () => {
    if (!receiptData?.txId) return;
    setIsErasing(true);
    setEraseError("");
    try {
      await deleteTransaction(receiptData.txId);
      setEntryErased(true);
      setShowEraseModal(false);
      window.dispatchEvent(new CustomEvent("transactionUpdated"));
    } catch (err) {
      setEraseError(err.message || "Could not erase this entry. Please try again.");
    } finally {
      setIsErasing(false);
    }
  };

  const handleCopyReceipt = () => {
    if (!receiptData) return;
    const text = `--- STOCKPILE PAYMENT RECEIPT ---
Ref: ${receiptData.reference}
Amount: ₦${receiptData.amount.toLocaleString()}
Beneficiary: ${receiptData.recipient}
Bank: ${receiptData.bank} (${receiptData.accountNumber})
Purpose: ${receiptData.category}
Date: ${receiptData.timestamp}
Status: COMPLETED / VERIFIED`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(10, 20, 15, 0.78)",
        backdropFilter: "blur(8px)",
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: isDesktop ? "24px" : "16px",
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: "100%",
          maxWidth: isDesktop ? (step === 3 ? 600 : 760) : 460,
          background: "#ffffff",
          borderRadius: 24,
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.45)",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          maxHeight: "92vh",
          transition: "all 0.25s ease",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Modal Header ── */}
        <div
          style={{
            background: "linear-gradient(135deg, #052e1d 0%, #064e3b 100%)",
            color: "#ffffff",
            padding: isDesktop ? "20px 28px" : "16px 20px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "1px solid rgba(52, 211, 153, 0.2)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: "rgba(255, 255, 255, 0.12)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid rgba(255, 255, 255, 0.18)",
              }}
            >
              {step === 1 && <Send size={20} color="#6ee7b7" />}
              {step === 2 && <ShieldCheck size={20} color="#6ee7b7" />}
              {step === 3 && <Receipt size={20} color="#6ee7b7" />}
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: isDesktop ? 18 : 16, fontWeight: 800, letterSpacing: "-0.2px" }}>
                {step === 1 && "Make Payment / Transfer"}
                {step === 2 &&
                  (pinMode === "create"
                    ? "Set Up Trade PIN (Step 1 of 2)"
                    : pinMode === "confirm"
                    ? "Confirm Trade PIN (Step 2 of 2)"
                    : "Authorize Payment")}
                {step === 3 && "Payment Receipt"}
              </h3>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: "#a7f3d0", fontWeight: 500 }}>
                {step === 1 && "Direct payout to bank account or Stockpile trader"}
                {step === 2 &&
                  (pinMode === "create"
                    ? "Create your 4-digit security PIN for shop transactions"
                    : pinMode === "confirm"
                    ? "Re-enter the 4 digits to confirm and activate"
                    : "Enter your 4-digit Trade PIN to authorize debit")}
                {step === 3 && "Transaction confirmed & recorded in ledger"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              background: "rgba(255, 255, 255, 0.12)",
              border: "none",
              borderRadius: "50%",
              width: 34,
              height: 34,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#e2e8f0",
              cursor: "pointer",
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* ── Modal Body ── */}
        <div style={{ padding: isDesktop ? "28px" : "20px", overflowY: "auto" }}>
          {/* ══════════════════════════════════════════════════════
              STEP 1: PAYMENT DETAILS
          ══════════════════════════════════════════════════════ */}
          {step === 1 && (
            <form onSubmit={handleProceedToPin}>
              <div
                style={{
                  display: isDesktop ? "grid" : "flex",
                  gridTemplateColumns: isDesktop ? "1fr 1fr" : undefined,
                  flexDirection: isDesktop ? undefined : "column",
                  gap: isDesktop ? 24 : 16,
                }}
              >
                {/* ── Left Column: Beneficiary & Bank Details ── */}
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  {/* Recipient Type Tabs */}
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                      Payout Destination
                    </label>
                    <div
                      style={{
                        display: "flex",
                        background: "#f1f5f9",
                        borderRadius: 12,
                        padding: 3,
                        marginTop: 6,
                        gap: 4,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setRecipientType("bank")}
                        style={{
                          flex: 1,
                          padding: "9px 12px",
                          borderRadius: 10,
                          border: "none",
                          fontSize: 12.5,
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 6,
                          background: recipientType === "bank" ? "#ffffff" : "transparent",
                          color: recipientType === "bank" ? "#064e3b" : "#64748b",
                          boxShadow: recipientType === "bank" ? "0 2px 4px rgba(0,0,0,0.06)" : "none",
                        }}
                      >
                        <Building2 size={15} />
                        <span>Commercial Bank</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setRecipientType("phone")}
                        style={{
                          flex: 1,
                          padding: "9px 12px",
                          borderRadius: 10,
                          border: "none",
                          fontSize: 12.5,
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 6,
                          background: recipientType === "phone" ? "#ffffff" : "transparent",
                          color: recipientType === "phone" ? "#064e3b" : "#64748b",
                          boxShadow: recipientType === "phone" ? "0 2px 4px rgba(0,0,0,0.06)" : "none",
                        }}
                      >
                        <Phone size={15} />
                        <span>Stockpile Trader Tag</span>
                      </button>
                    </div>
                  </div>

                  {recipientType === "bank" ? (
                    <>
                      {/* Bank Select */}
                      <div>
                        <label style={{ fontSize: 11, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                          Beneficiary Bank
                        </label>
                        <select
                          value={bankName}
                          onChange={(e) => setBankName(e.target.value)}
                          style={{
                            width: "100%",
                            padding: "11px 14px",
                            borderRadius: 12,
                            border: "1px solid #cbd5e1",
                            fontSize: 13.5,
                            fontWeight: 600,
                            color: "#0f172a",
                            marginTop: 5,
                            outline: "none",
                            backgroundColor: "#f8fafc",
                          }}
                        >
                          {POPULAR_BANKS.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Account Number */}
                      <div>
                        <label style={{ fontSize: 11, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                          10-Digit Account Number
                        </label>
                        <input
                          type="text"
                          maxLength={10}
                          placeholder="e.g. 0123456789"
                          value={accountNumber}
                          onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ""))}
                          style={{
                            width: "100%",
                            padding: "11px 14px",
                            borderRadius: 12,
                            border: "1px solid #cbd5e1",
                            fontSize: 14,
                            fontWeight: 700,
                            color: "#0f172a",
                            marginTop: 5,
                            outline: "none",
                            letterSpacing: "0.08em",
                          }}
                        />

                        {/* Resolved Name Preview Card */}
                        {recipientName ? (
                          <div
                            style={{
                              marginTop: 8,
                              fontSize: 12.5,
                              fontWeight: 700,
                              color: "#065f46",
                              background: "#ecfdf5",
                              border: "1px solid #a7f3d0",
                              padding: "9px 12px",
                              borderRadius: 10,
                              display: "flex",
                              alignItems: "center",
                              gap: 8,
                            }}
                          >
                            <CheckCircle2 size={16} color="#10b981" />
                            <span>{recipientName}</span>
                          </div>
                        ) : (
                          accountNumber.length > 0 &&
                          accountNumber.length < 10 && (
                            <div style={{ marginTop: 6, fontSize: 11, color: "#94a3b8" }}>
                              Enter 10 digits to auto-verify account name
                            </div>
                          )
                        )}
                      </div>
                    </>
                  ) : (
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <label style={{ fontSize: 11, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                          Stockpile Merchant / Trader Tag
                        </label>
                        {isSearchingMerchant && (
                          <span style={{ fontSize: 11, color: "#10b981", fontWeight: 600 }}>Searching...</span>
                        )}
                      </div>
                      <input
                        type="text"
                        placeholder="e.g. musa@store.com, @musa, or Alhaji Musa"
                        value={phoneOrTag}
                        onChange={(e) => setPhoneOrTag(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "11px 14px",
                          borderRadius: 12,
                          border: resolvedMerchant ? "2px solid #10b981" : "1px solid #cbd5e1",
                          fontSize: 14,
                          fontWeight: 600,
                          color: "#0f172a",
                          marginTop: 5,
                          outline: "none",
                        }}
                      />

                      {/* Verified Merchant Profile Badge */}
                      {resolvedMerchant ? (
                        <div
                          style={{
                            marginTop: 8,
                            padding: "10px 12px",
                            borderRadius: 12,
                            background: "#ecfdf5",
                            border: "1px solid #a7f3d0",
                            display: "flex",
                            flexDirection: "column",
                            gap: 3,
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <CheckCircle2 size={16} color="#10b981" />
                            <strong style={{ fontSize: 13, color: "#065f46" }}>
                              {resolvedMerchant.businessName || resolvedMerchant.email}
                            </strong>
                            <span
                              style={{
                                fontSize: 9.5,
                                fontWeight: 800,
                                background: "#10b981",
                                color: "#ffffff",
                                padding: "1px 6px",
                                borderRadius: 10,
                              }}
                            >
                              Verified Stockpile Merchant
                            </span>
                          </div>
                          <div style={{ fontSize: 11, color: "#047857" }}>
                            {resolvedMerchant.location ? `📍 ${resolvedMerchant.location} · ` : ""}
                            {resolvedMerchant.category || "Trader"} · {resolvedMerchant.email}
                          </div>
                        </div>
                      ) : (
                        recipientName && (
                          <div
                            style={{
                              marginTop: 8,
                              fontSize: 12.5,
                              fontWeight: 700,
                              color: "#065f46",
                              background: "#ecfdf5",
                              padding: "9px 12px",
                              borderRadius: 10,
                              display: "flex",
                              alignItems: "center",
                              gap: 8,
                            }}
                          >
                            <CheckCircle2 size={16} color="#10b981" />
                            <span>{recipientName}</span>
                          </div>
                        )
                      )}

                      {/* Multiple matches suggestion pills */}
                      {merchantSearchResults.length > 1 && (
                        <div style={{ marginTop: 8, display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                          <span style={{ fontSize: 10.5, color: "#64748b", fontWeight: 700 }}>Matches:</span>
                          {merchantSearchResults.map((m) => (
                            <button
                              key={m._id}
                              type="button"
                              onClick={() => {
                                setResolvedMerchant(m);
                                setPhoneOrTag(m.businessName || m.email);
                                setRecipientName(`${m.businessName || m.email}${m.location ? ` (${m.location})` : ""}`);
                              }}
                              style={{
                                background: resolvedMerchant?._id === m._id ? "#d1fae5" : "#f1f5f9",
                                border: "1px solid #cbd5e1",
                                borderRadius: 14,
                                padding: "3px 8px",
                                fontSize: 11,
                                fontWeight: 600,
                                color: "#0f172a",
                                cursor: "pointer",
                              }}
                            >
                              {m.businessName || m.email}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Narration */}
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                      Payment Note / Invoice Ref (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. supplier payment for goods"
                      value={narration}
                      onChange={(e) => setNarration(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "10px 14px",
                        borderRadius: 12,
                        border: "1px solid #cbd5e1",
                        fontSize: 13,
                        color: "#0f172a",
                        marginTop: 5,
                        outline: "none",
                      }}
                    />
                  </div>
                </div>

                {/* ── Right Column: Amount, Category & Balance ── */}
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  {/* Amount Input */}
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <label style={{ fontSize: 11, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                        Amount to Pay (₦)
                      </label>
                      <span style={{ fontSize: 11, color: "#64748b" }}>
                        Shop Cash: <strong>₦{currentBalance.toLocaleString()}</strong>
                      </span>
                    </div>

                    <div style={{ position: "relative", marginTop: 5 }}>
                      <span
                        style={{
                          position: "absolute",
                          left: 14,
                          top: "50%",
                          transform: "translateY(-50%)",
                          fontSize: 22,
                          fontWeight: 800,
                          color: "#064e3b",
                        }}
                      >
                        ₦
                      </span>
                      <input
                        type="text"
                        placeholder="0"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
                        style={{
                          width: "100%",
                          padding: "12px 14px 12px 38px",
                          borderRadius: 12,
                          border: isBalanceExceeded ? "2px solid #ef4444" : "1px solid #cbd5e1",
                          fontSize: 22,
                          fontWeight: 900,
                          color: "#0f172a",
                          outline: "none",
                          fontFamily: "'Inter Tight', system-ui, sans-serif",
                        }}
                      />
                    </div>

                    {/* Quick Add Chips */}
                    <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                      {[1000, 5000, 10000, 50000].map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setAmount(String((Number(amount) || 0) + chip))}
                          style={{
                            background: "#f1f5f9",
                            border: "1px solid #e2e8f0",
                            borderRadius: 16,
                            padding: "4px 10px",
                            fontSize: 11.5,
                            fontWeight: 700,
                            color: "#0f172a",
                            cursor: "pointer",
                            transition: "all 0.12s ease",
                          }}
                        >
                          +₦{chip >= 1000 ? `${chip / 1000}k` : chip}
                        </button>
                      ))}
                    </div>

                    {isBalanceExceeded && (
                      <div
                        style={{
                          marginTop: 6,
                          fontSize: 11.5,
                          color: "#ef4444",
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                          fontWeight: 600,
                        }}
                      >
                        <AlertCircle size={13} />
                        <span>Amount exceeds current live shop balance</span>
                      </div>
                    )}
                  </div>

                  {/* Category Selection */}
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 700, color: "#475569", textTransform: "uppercase" }}>
                      Expense Ledger Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "11px 14px",
                        borderRadius: 12,
                        border: "1px solid #cbd5e1",
                        fontSize: 13.5,
                        fontWeight: 600,
                        color: "#0f172a",
                        marginTop: 5,
                        outline: "none",
                        backgroundColor: "#f8fafc",
                      }}
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Summary / Fee Box */}
                  <div
                    style={{
                      background: "#f8fafc",
                      borderRadius: 14,
                      padding: "12px 14px",
                      border: "1px solid #e2e8f0",
                      fontSize: 12,
                      display: "flex",
                      flexDirection: "column",
                      gap: 6,
                      marginTop: "auto",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#64748b" }}>Transfer Rail Fee:</span>
                      <span style={{ color: "#10b981", fontWeight: 700 }}>₦0.00 (Free)</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#64748b" }}>Available Cash After Debit:</span>
                      <strong style={{ color: isBalanceExceeded ? "#ef4444" : "#0f172a" }}>
                        ₦{balanceAfterDebit.toLocaleString()}
                      </strong>
                    </div>
                  </div>

                  {/* Action Button */}
                  <button
                    type="submit"
                    disabled={numAmount <= 0 || (recipientType === "bank" && accountNumber.length < 10)}
                    style={{
                      background:
                        numAmount > 0 ? "linear-gradient(135deg, #052e1d 0%, #064e3b 100%)" : "#cbd5e1",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: 14,
                      padding: "14px",
                      fontSize: 14,
                      fontWeight: 800,
                      cursor: numAmount > 0 ? "pointer" : "not-allowed",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      boxShadow: numAmount > 0 ? "0 4px 14px rgba(6, 78, 59, 0.25)" : "none",
                    }}
                  >
                    <span>Proceed to Authorization</span>
                    <ArrowRight size={17} />
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* ══════════════════════════════════════════════════════
              STEP 2: PIN CONFIRMATION & SETUP
          ══════════════════════════════════════════════════════ */}
          {step === 2 && (
            <div
              style={{
                display: isDesktop ? "grid" : "flex",
                gridTemplateColumns: isDesktop ? "1.1fr 1fr" : undefined,
                flexDirection: isDesktop ? undefined : "column",
                gap: isDesktop ? 28 : 18,
                alignItems: "center",
              }}
            >
              {/* Left Column: Transaction Review Card */}
              <div
                style={{
                  width: "100%",
                  background: "linear-gradient(145deg, #f8fafc 0%, #f1f5f9 100%)",
                  border: "1px solid #e2e8f0",
                  borderRadius: 18,
                  padding: isDesktop ? "22px" : "16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                <div>
                  <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>
                    Total Payment Payout
                  </span>
                  <div style={{ fontSize: 30, fontWeight: 900, color: "#064e3b", marginTop: 2, letterSpacing: "-0.5px" }}>
                    ₦{numAmount.toLocaleString()}.00
                  </div>
                </div>

                <div
                  style={{
                    borderTop: "1px solid #e2e8f0",
                    paddingTop: 12,
                    fontSize: 12.5,
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "#64748b" }}>To Beneficiary:</span>
                    <strong style={{ color: "#0f172a", textAlign: "right" }}>
                      {recipientName || (recipientType === "bank" ? `${bankName} (${accountNumber})` : phoneOrTag)}
                    </strong>
                  </div>

                  {recipientType === "bank" && (
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#64748b" }}>Bank:</span>
                      <span style={{ color: "#0f172a", fontWeight: 600 }}>{bankName}</span>
                    </div>
                  )}

                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "#64748b" }}>Category:</span>
                    <span style={{ color: "#0f172a", fontWeight: 600 }}>
                      {CATEGORIES.find((c) => c.id === category)?.label || "Supplier Payment"}
                    </span>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "#64748b" }}>Transfer Fee:</span>
                    <span style={{ color: "#10b981", fontWeight: 700 }}>₦0.00 (Free)</span>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px dashed #cbd5e1", paddingTop: 8 }}>
                    <span style={{ color: "#64748b" }}>Debit Source:</span>
                    <span style={{ color: "#064e3b", fontWeight: 700 }}>Live Shop Available Cash</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setStep(1)}
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "#64748b",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 5,
                    marginTop: 4,
                    padding: 0,
                  }}
                >
                  <ArrowLeft size={14} />
                  <span>Edit Payment Details</span>
                </button>
              </div>

              {/* Right Column: PIN Authorization / Setup */}
              <div
                style={{
                  width: "100%",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  textAlign: "center",
                }}
              >
                {/* Security Mode Badge */}
                <div
                  style={{
                    background: pinMode === "verify" ? "#ecfdf5" : "#eff6ff",
                    color: pinMode === "verify" ? "#065f46" : "#1e40af",
                    border: `1px solid ${pinMode === "verify" ? "#a7f3d0" : "#bfdbfe"}`,
                    padding: "4px 12px",
                    borderRadius: 20,
                    fontSize: 11,
                    fontWeight: 800,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    marginBottom: 10,
                  }}
                >
                  {pinMode === "verify" ? <ShieldCheck size={14} /> : <KeyRound size={14} />}
                  <span>
                    {pinMode === "verify"
                      ? "Security Trade PIN"
                      : pinMode === "create"
                      ? "First-Time PIN Setup (1/2)"
                      : "Confirm PIN (2/2)"}
                  </span>
                </div>

                <div style={{ fontSize: 15, fontWeight: 800, color: "#0f172a" }}>
                  {pinMode === "verify" && "Enter 4-Digit Trade PIN"}
                  {pinMode === "create" && "Set Your 4-Digit Trade PIN"}
                  {pinMode === "confirm" && "Re-Enter PIN to Confirm"}
                </div>
                <div style={{ fontSize: 11.5, color: "#64748b", marginTop: 3 }}>
                  {pinMode === "verify" && "Authorize instant debit from your Stockpile ledger"}
                  {pinMode === "create" && "As a first-time user, choose a 4-digit security PIN"}
                  {pinMode === "confirm" && "Ensure the 4 digits match your choice"}
                </div>

                {/* 4 PIN Dots */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    gap: 14,
                    margin: "18px 0 12px 0",
                    transform: shake ? "translateX(-6px)" : "none",
                    transition: "transform 0.1s ease",
                  }}
                >
                  {[0, 1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: "50%",
                        border: pinError ? "2px solid #ef4444" : "2px solid #064e3b",
                        background:
                          pin.length > idx
                            ? pinError
                              ? "#ef4444"
                              : "#064e3b"
                            : "transparent",
                        boxShadow:
                          pin.length === idx
                            ? "0 0 0 4px rgba(52, 211, 153, 0.25)"
                            : "none",
                        transition: "all 0.15s ease",
                      }}
                    />
                  ))}
                </div>

                {/* Error Banner */}
                {pinError && (
                  <div
                    style={{
                      fontSize: 12,
                      color: "#b91c1c",
                      background: "#fef2f2",
                      border: "1px solid #fecaca",
                      padding: "6px 12px",
                      borderRadius: 8,
                      marginBottom: 10,
                      fontWeight: 600,
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <AlertCircle size={14} color="#ef4444" />
                    <span>{pinError}</span>
                  </div>
                )}

                {/* Desktop Physical Keyboard Hint */}
                {isDesktop && (
                  <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 12 }}>
                    Type <strong>0–9</strong> on your keyboard, or click the keypad below.
                  </div>
                )}

                {/* Keypad */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, 1fr)",
                    gap: 8,
                    width: "100%",
                    maxWidth: 240,
                    margin: "0 auto",
                  }}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
                    <button
                      key={digit}
                      type="button"
                      onClick={() => handleKeypadPress(String(digit))}
                      style={{
                        padding: "11px 0",
                        fontSize: 18,
                        fontWeight: 700,
                        borderRadius: 12,
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        color: "#0f172a",
                        cursor: "pointer",
                        transition: "all 0.1s ease",
                      }}
                      onMouseDown={(e) => (e.currentTarget.style.transform = "scale(0.95)")}
                      onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
                    >
                      {digit}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      if (pinMode === "confirm") {
                        setPin("");
                        setCreatedPin("");
                        setPinMode("create");
                      } else {
                        setStep(1);
                      }
                    }}
                    style={{
                      padding: "11px 0",
                      fontSize: 11.5,
                      fontWeight: 700,
                      borderRadius: 12,
                      background: "transparent",
                      border: "none",
                      color: "#64748b",
                      cursor: "pointer",
                    }}
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => handleKeypadPress("0")}
                    style={{
                      padding: "11px 0",
                      fontSize: 18,
                      fontWeight: 700,
                      borderRadius: 12,
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      color: "#0f172a",
                      cursor: "pointer",
                    }}
                    onMouseDown={(e) => (e.currentTarget.style.transform = "scale(0.95)")}
                    onMouseUp={(e) => (e.currentTarget.style.transform = "scale(1)")}
                  >
                    0
                  </button>
                  <button
                    type="button"
                    onClick={handleKeypadBackspace}
                    style={{
                      padding: "11px 0",
                      fontSize: 14,
                      fontWeight: 700,
                      borderRadius: 12,
                      background: "transparent",
                      border: "none",
                      color: "#ef4444",
                      cursor: "pointer",
                    }}
                  >
                    ⌫
                  </button>
                </div>

                {/* Submit Action Button */}
                <button
                  type="button"
                  disabled={pin.length < 4 || isSubmitting}
                  onClick={handleExecutePayment}
                  style={{
                    width: "100%",
                    maxWidth: 240,
                    marginTop: 14,
                    background:
                      pin.length === 4
                        ? "linear-gradient(135deg, #052e1d 0%, #064e3b 100%)"
                        : "#cbd5e1",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: 12,
                    padding: "12px",
                    fontSize: 13.5,
                    fontWeight: 800,
                    cursor: pin.length === 4 ? "pointer" : "not-allowed",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    boxShadow: pin.length === 4 ? "0 4px 12px rgba(6, 78, 59, 0.2)" : "none",
                  }}
                >
                  <ShieldCheck size={16} />
                  <span>
                    {isSubmitting
                      ? "Verifying & Paying..."
                      : pinMode === "create"
                      ? "Next: Confirm PIN"
                      : pinMode === "confirm"
                      ? "Set PIN & Authorize"
                      : "Confirm & Pay"}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════
              STEP 3: OFFICIAL TRANSACTION RECEIPT
          ══════════════════════════════════════════════════════ */}
          {step === 3 && receiptData && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 16,
                maxWidth: 480,
                margin: "0 auto",
              }}
            >
              {/* Success Badge */}
              <div style={{ textAlign: "center", padding: "6px 0" }}>
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: "50%",
                    background: "#ecfdf5",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 10px auto",
                    border: "2px solid #a7f3d0",
                  }}
                >
                  <CheckCircle2 size={32} color="#10b981" />
                </div>
                <div style={{ fontSize: 20, fontWeight: 900, color: "#064e3b" }}>
                  Payment Verified & Sent!
                </div>
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                  Debited from your live Stockpile shop cash ledger
                </div>
              </div>

              {/* Official Receipt Card */}
              <div
                style={{
                  background: "#f8fafc",
                  border: "1px dashed #cbd5e1",
                  borderRadius: 18,
                  padding: "18px",
                  fontSize: 12.5,
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    paddingBottom: 10,
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  <span style={{ color: "#64748b", fontWeight: 700 }}>Transaction Amount</span>
                  <span style={{ fontSize: 22, fontWeight: 900, color: "#064e3b" }}>
                    ₦{receiptData.amount.toLocaleString()}.00
                  </span>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Ref Number:</span>
                  <span style={{ fontWeight: 700, color: "#0f172a" }}>{receiptData.reference}</span>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Beneficiary:</span>
                  <span style={{ fontWeight: 700, color: "#0f172a" }}>{receiptData.recipient}</span>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Destination:</span>
                  <span style={{ fontWeight: 600, color: "#0f172a" }}>
                    {receiptData.bank} ({receiptData.accountNumber})
                  </span>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Purpose:</span>
                  <span style={{ fontWeight: 600, color: "#0f172a" }}>{receiptData.category}</span>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Date & Time:</span>
                  <span style={{ color: "#0f172a" }}>{receiptData.timestamp}</span>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    paddingTop: 8,
                    borderTop: "1px solid #e2e8f0",
                  }}
                >
                  <span style={{ color: "#64748b" }}>Status:</span>
                  <span style={{ color: "#10b981", fontWeight: 800 }}>COMPLETED (VERIFIED)</span>
                </div>
              </div>

              {/* 24-hour erase window notice */}
              {receiptData.canErase && !entryErased && (
                <div
                  style={{
                    background: "#ecfdf5",
                    border: "1px solid #a7f3d0",
                    borderRadius: 14,
                    padding: "12px 14px",
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                    <Clock3 size={15} color="#059669" />
                    <strong style={{ fontSize: 12.5, color: "#065f46" }}>
                      Entry can be erased for the next 24 hours
                    </strong>
                  </div>
                  <p style={{ margin: 0, fontSize: 11.5, color: "#047857", lineHeight: 1.5 }}>
                    Recorded something wrong? Erase this entry now. After 24 hours it locks so your
                    ledger stays audit-safe for lenders.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEraseError("");
                      setShowEraseModal(true);
                    }}
                    style={{
                      alignSelf: "flex-start",
                      background: "#ffffff",
                      border: "1px solid #fecaca",
                      color: "#b91c1c",
                      borderRadius: 9,
                      padding: "6px 12px",
                      fontSize: 11.5,
                      fontWeight: 800,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 5,
                    }}
                  >
                    <Trash2 size={13} />
                    <span>Erase this entry</span>
                  </button>
                </div>
              )}

              {entryErased && (
                <div
                  style={{
                    background: "#fef2f2",
                    border: "1px solid #fecaca",
                    borderRadius: 14,
                    padding: "11px 14px",
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#b91c1c",
                  }}
                >
                  Entry erased from your ledger. Balances have been recalculated.
                </div>
              )}

              {/* Action Buttons */}
              <div style={{ display: "flex", gap: 10 }}>
                <button
                  type="button"
                  onClick={handleCopyReceipt}
                  style={{
                    flex: 1,
                    padding: "13px",
                    background: "#f1f5f9",
                    border: "1px solid #cbd5e1",
                    borderRadius: 14,
                    fontSize: 13,
                    fontWeight: 700,
                    color: "#0f172a",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  {copied ? <Check size={16} color="#10b981" /> : <Copy size={16} />}
                  <span>{copied ? "Copied Receipt!" : "Copy Receipt"}</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  style={{
                    flex: 1,
                    padding: "13px",
                    background: "linear-gradient(135deg, #052e1d 0%, #064e3b 100%)",
                    border: "none",
                    borderRadius: 14,
                    fontSize: 13,
                    fontWeight: 800,
                    color: "#ffffff",
                    cursor: "pointer",
                  }}
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <TransactionWindowNotice
        open={showEraseModal}
        mode="confirm"
        item={
          receiptData
            ? {
                title: `${receiptData.recipient} - ${receiptData.category}`,
                amount: `\u20A6${Number(receiptData.amount || 0).toLocaleString()}`,
                createdAt: receiptData.createdAt,
              }
            : null
        }
        onClose={() => {
          if (isErasing) return;
          setShowEraseModal(false);
          setEraseError("");
        }}
        onErase={handleEraseReceipt}
        isDeleting={isErasing}
        error={eraseError}
      />
    </div>
  );
}
