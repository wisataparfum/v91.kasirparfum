const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || '';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '4h';

function getSigningKey() {
  if (Buffer.byteLength(JWT_SECRET) < 32) throw new Error('JWT_SECRET belum dikonfigurasi.');
  return JWT_SECRET;
}

function signUserToken(user) {
  return jwt.sign(
    {
      username: user.username,
      role: user.role,
      namaLengkap: user.namaLengkap
    },
    getSigningKey(),
    { expiresIn: JWT_EXPIRES_IN, algorithm: 'HS256', issuer: 'kasirparfum-v91' }
  );
}

/**
 * Middleware wajib login (Authorization: Bearer <token>)
 */
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ status: 'error', message: 'Akses ditolak. Silakan login terlebih dahulu.' });
  }
  try {
    req.user = jwt.verify(token, getSigningKey(), { algorithms: ['HS256'], issuer: 'kasirparfum-v91' });
    return next();
  } catch (err) {
    return res.status(401).json({ status: 'error', message: 'Sesi login tidak valid atau telah kedaluwarsa.' });
  }
}

/**
 * Middleware opsional: parse token jika tersedia (untuk endpoint bootstrap sebelum login)
 */
function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (token) {
    try {
      req.user = jwt.verify(token, getSigningKey(), { algorithms: ['HS256'], issuer: 'kasirparfum-v91' });
    } catch (_) {
      req.user = null;
    }
  }
  return next();
}

/**
 * Middleware khusus Pemilik / Administrator
 */
function requireOwner(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ status: 'error', message: 'Akses ditolak. Silakan login terlebih dahulu.' });
  }
  if (req.user.role !== 'Pemilik' && req.user.role !== 'Administrator') {
    return res.status(403).json({ status: 'error', message: 'Akses ditolak. Fitur ini khusus untuk Pemilik.' });
  }
  return next();
}

module.exports = {
  signUserToken,
  requireAuth,
  optionalAuth,
  requireOwner
};
