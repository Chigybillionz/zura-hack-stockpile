export const DELETE_WINDOW_MS = 24 * 60 * 60 * 1000;

/** When the entry was added to the ledger (not the trade date). */
export const getRecordedAt = (item) => {
  const raw = item?.createdAt;
  if (!raw) return null;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

/** Milliseconds left in the 24h correction window. */
export const getEraseTimeLeft = (item) => {
  const recordedAt = getRecordedAt(item);
  if (!recordedAt) return 0;
  const age = Date.now() - recordedAt.getTime();
  if (age < 0 || age >= DELETE_WINDOW_MS) return 0;
  return DELETE_WINDOW_MS - age;
};

export const canEraseTransaction = (item) => getEraseTimeLeft(item) > 0;
