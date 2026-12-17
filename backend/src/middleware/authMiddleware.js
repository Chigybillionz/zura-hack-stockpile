const jwt = require('jsonwebtoken');

const readBearerToken = (req) => {
  const authorization = req.get('authorization') || '';
  const match = /^Bearer\s+([^\s]+)$/i.exec(authorization);
  return match?.[1] || null;
};

const verifyToken = (token) => jwt.verify(token, process.env.JWT_SECRET);

const protect = (req, res, next) => {
  const token = readBearerToken(req);
  if (!token || !process.env.JWT_SECRET) {
    return res.status(401).json({ message: 'Not authorized, please log in' });
  }

  try {
    const decoded = verifyToken(token);
    if (!decoded.id || decoded.purpose) {
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
    req.user = { id: String(decoded.id) };
    return next();
  } catch {
    return res.status(401).json({ message: 'Not authorized, token failed' });
  }
};

const requireRecoveryToken = (purpose) => (req, res, next) => {
  const token = readBearerToken(req);
  if (!token || !process.env.JWT_SECRET) {
    return res.status(401).json({ message: 'A verified recovery code is required' });
  }

  try {
    const decoded = verifyToken(token);
    if (decoded.id && decoded.purpose === purpose) {
      req.user = { id: String(decoded.id), purpose };
      return next();
    }
  } catch {
    // All recovery token failures use the same response.
  }

  return res.status(401).json({ message: 'Recovery token is invalid or expired' });
};

module.exports = { protect, requireRecoveryToken };
