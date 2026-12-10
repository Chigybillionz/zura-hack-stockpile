const DEFAULT_COUNTRY_CODE = '234'; // Nigeria

/**
 * Turns whatever the merchant typed ("0803 123 4567", "+234 803 123 4567",
 * "8031234567") into a bare international number: "2348031234567".
 * Returns null when the value cannot be a phone number.
 */
export function normalizeWhatsAppNumber(raw, defaultCountryCode = DEFAULT_COUNTRY_CODE) {
  if (raw === undefined || raw === null) return null;

  let digits = String(raw).trim().replace(/[^\d+]/g, '');
  if (!digits) return null;

  if (digits.startsWith('+')) digits = digits.slice(1);
  if (digits.startsWith('00')) digits = digits.slice(2);
  digits = digits.replace(/\D/g, '');

  if (!digits) return null;

  if (digits.startsWith('0')) {
    digits = defaultCountryCode + digits.slice(1);
  } else if (digits.length === 10) {
    digits = defaultCountryCode + digits;
  }

  return digits.length >= 11 && digits.length <= 15 ? digits : null;
}

/**
 * Builds the WhatsApp chat link the merchant's own WhatsApp opens,
 * with the reminder message pre-filled.
 */
export function buildWhatsAppLink(phoneNumber, message) {
  const number = normalizeWhatsAppNumber(phoneNumber);
  if (!number) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(message || '')}`;
}

/** Pretty display: 2348031234567 -> +234 803 123 4567 */
export function formatWhatsAppNumber(phoneNumber) {
  const number = normalizeWhatsAppNumber(phoneNumber);
  if (!number) return phoneNumber || '';
  if (number.startsWith('234') && number.length === 13) {
    return `+234 ${number.slice(3, 6)} ${number.slice(6, 9)} ${number.slice(9)}`;
  }
  return `+${number}`;
}
