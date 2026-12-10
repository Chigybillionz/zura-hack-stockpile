import { AlertTriangle, Clock3, ShieldCheck, Trash2, X } from "lucide-react";
import { canEraseTransaction } from "./transactionWindow";

const overlayStyle = {
  position: "fixed",
  inset: 0,
  backgroundColor: "rgba(10, 20, 15, 0.78)",
  backdropFilter: "blur(8px)",
  zIndex: 100000,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 16,
};

const cardStyle = {
  width: "100%",
  maxWidth: 420,
  background: "#ffffff",
  borderRadius: 22,
  padding: 24,
  boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.45)",
};

const primaryButton = {
  width: "100%",
  padding: "13px",
  background: "linear-gradient(135deg, #052e1d 0%, #064e3b 100%)",
  color: "#ffffff",
  border: "none",
  borderRadius: 14,
  fontSize: 13.5,
  fontWeight: 800,
  cursor: "pointer",
};

const dangerButton = {
  width: "100%",
  padding: "13px",
  background: "#fef2f2",
  color: "#b91c1c",
  border: "1px solid #fecaca",
  borderRadius: 14,
  fontSize: 13.5,
  fontWeight: 800,
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 7,
};

/**
 * mode="saved"   → the pop-up shown right after a transaction is recorded
 * mode="confirm" → confirmation before erasing an existing entry
 */
export default function TransactionWindowNotice({
  open,
  mode = "saved",
  item = null,
  onClose,
  onErase,
  isDeleting = false,
  error = "",
}) {
  if (!open) return null;

  const isSaved = mode === "saved";
  const alreadyLocked = !isSaved && !canEraseTransaction(item);

  return (
    <div style={overlayStyle} onClick={isDeleting ? undefined : onClose}>
      <div style={cardStyle} onClick={(event) => event.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div
            style={{
              width: 46,
              height: 46,
              borderRadius: 14,
              background: isSaved ? "#ecfdf5" : "#fef2f2",
              border: `1px solid ${isSaved ? "#a7f3d0" : "#fecaca"}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {isSaved ? <Clock3 size={22} color="#059669" /> : <Trash2 size={20} color="#dc2626" />}
          </div>
          {!isDeleting && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              style={{
                background: "none",
                border: "none",
                color: "#94a3b8",
                cursor: "pointer",
                padding: 4,
              }}
            >
              <X size={20} />
            </button>
          )}
        </div>

        <h3 style={{ margin: "14px 0 6px", fontSize: 18, fontWeight: 900, color: "#0f172a" }}>
          {isSaved ? "Transaction recorded" : "Erase this transaction?"}
        </h3>

        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, color: "#475569" }}>
          {isSaved ? (
            <>
              Mistake? You have <strong>24 hours</strong> to erase this entry from your ledger. After
              24 hours it is locked, so your ledger stays audit-safe.
            </>
          ) : alreadyLocked ? (
            <>
              This entry is more than 24 hours old, so it is locked and can no longer be erased.
            </>
          ) : (
            <>
              <strong>{item?.title || "This entry"}</strong> will be removed from your ledger and your
              balances and credit sale records will be updated. This cannot be undone.
            </>
          )}
        </p>

        {(isSaved || !alreadyLocked) && item && (
          <div
            style={{
              marginTop: 14,
              padding: "10px 12px",
              borderRadius: 12,
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              fontSize: 12,
              display: "flex",
              justifyContent: "space-between",
              gap: 10,
              color: "#334155",
            }}
          >
            <span
              style={{
                fontWeight: 700,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {item.title || "Transaction"}
            </span>
            <span style={{ fontWeight: 800, flexShrink: 0 }}>{item.amount}</span>
          </div>
        )}

        {isSaved && (
          <div
            style={{
              marginTop: 10,
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: 11.5,
              fontWeight: 700,
              color: "#059669",
            }}
          >
            <Clock3 size={13} />
            <span>Erase window: 24 hours from now</span>
          </div>
        )}

        {error && (
          <div
            style={{
              marginTop: 12,
              display: "flex",
              alignItems: "flex-start",
              gap: 7,
              background: "#fef2f2",
              border: "1px solid #fecaca",
              borderRadius: 10,
              padding: "8px 10px",
              fontSize: 12,
              fontWeight: 600,
              color: "#b91c1c",
            }}
          >
            <AlertTriangle size={15} />
            <span>{error}</span>
          </div>
        )}

        <div style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 9 }}>
          {isSaved && (
            <button type="button" onClick={onClose} style={primaryButton} disabled={isDeleting}>
              Keep this record
            </button>
          )}

          {(isSaved || !alreadyLocked) && (
            <button
              type="button"
              onClick={onErase}
              disabled={isDeleting}
              style={{ ...dangerButton, opacity: isDeleting ? 0.6 : 1 }}
            >
              <Trash2 size={15} />
              <span>
                {isDeleting
                  ? "Erasing..."
                  : isSaved
                    ? "Erase this entry instead"
                    : "Yes, erase transaction"}
              </span>
            </button>
          )}

          {!isSaved && (
            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              style={{
                background: "none",
                border: "none",
                color: "#64748b",
                fontSize: 12.5,
                fontWeight: 700,
                cursor: "pointer",
                padding: "6px 0",
              }}
            >
              Cancel
            </button>
          )}

          {!isSaved && alreadyLocked && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontSize: 11.5,
                fontWeight: 700,
                color: "#64748b",
              }}
            >
              <ShieldCheck size={13} />
              <span>Locked entries keep your ledger verifiable for lenders.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
