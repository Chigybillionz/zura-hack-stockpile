function formatNumber(value, locale, options) {
  const number = Number(value);
  return locale === undefined
    ? number.toLocaleString(undefined, options)
    : number.toLocaleString(locale, options);
}

function formatNaira(value, { locale = 'en-NG', absolute = false, round = false } = {}) {
  let amount = Number(value) || 0;
  if (round) amount = Math.round(amount);
  if (absolute) amount = Math.abs(amount);
  return `\u20A6${formatNumber(amount, locale)}`;
}

function formatNairaText(value) {
  return `${formatNumber(Math.round(Number(value) || 0), 'en-NG')} naira`;
}

function formatDate(value, locale, options) {
  return new Date(value).toLocaleDateString(locale, options);
}

function formatTime(value, locale, options) {
  return new Date(value).toLocaleTimeString(locale, options);
}

module.exports = { formatNumber, formatNaira, formatNairaText, formatDate, formatTime };
