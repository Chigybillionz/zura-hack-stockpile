const DEFAULT_COUNTRY_CODE = '234'; // Nigeria

/**
 * Turns whatever the merchant typed ("0803 123 4567", "+234 803 123 4567",
 * "8031234567", "234-803-123-4567") into a bare international number that
 * WhatsApp deep links accept: "2348031234567".
 * Returns null when the value cannot be a phone number.
 */
function normalizeWhatsAppNumber(raw, defaultCountryCode = DEFAULT_COUNTRY_CODE) {
  if (raw === undefined || raw === null) return null;

  let digits = String(raw)
    .trim()
    .replace(/[^\d+]/g, '');
  if (!digits) return null;

  if (digits.startsWith('+')) digits = digits.slice(1);
  if (digits.startsWith('00')) digits = digits.slice(2);
  digits = digits.replace(/\D/g, '');

  if (!digits) return null;

  // Local format: 0803 123 4567
  if (digits.startsWith('0')) {
    digits = defaultCountryCode + digits.slice(1);
    // Local format without the leading zero: 803 123 4567
  } else if (digits.length === 10) {
    digits = defaultCountryCode + digits;
  }

  // International numbers are 11-15 digits (country code included).
  return digits.length >= 11 && digits.length <= 15 ? digits : null;
}

module.exports = { normalizeWhatsAppNumber, DEFAULT_COUNTRY_CODE };
