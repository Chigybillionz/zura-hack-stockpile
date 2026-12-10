const normalizeTraderTag = (value) =>
  String(value || '')
    .trim()
    .replace(/^@/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');

const getTraderTag = (user) =>
  normalizeTraderTag(
    user.businessName || user.email?.split('@')[0] || 'trader'
  );

const createTraderTagRegex = (value, exact = false) => {
  const parts = String(value || '')
    .trim()
    .replace(/^@/, '')
    .split(/[^a-z0-9]+/i)
    .filter(Boolean)
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

  if (!parts.length) return null;

  const pattern = parts.join('[^a-z0-9]*');
  return new RegExp(exact ? `^${pattern}$` : pattern, 'i');
};

module.exports = { normalizeTraderTag, getTraderTag, createTraderTagRegex };
