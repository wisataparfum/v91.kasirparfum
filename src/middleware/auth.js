const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || '';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const SESSION_COOKIE_NAME = 'wp_pos_session';
const SESSION_MAX_AGE_SEC = 7 * 24 * 60 * 60;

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

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of String(cookieHeader).split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch (_) {
        out[key] = val;
      }
    }
  }
  return out;
}

function extractTokenFromRequest(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE_NAME] || '';
}

function isHttpsRequest(req) {
  return Boolean(req.secure || String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https');
}

function setSessionCookie(req, res, token) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_MAX_AGE_SEC}`
  ];
  if (isHttpsRequest(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req, res) {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT'
  ];
  if (isHttpsRequest(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

/**
 * Middleware wajib login (Authorization: Bearer <token> atau cookie sesi HttpOnly)
 */
function requireAuth(req, res, next) {
  const token = extractTokenFromRequest(req);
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
 * Middleware opsional: parse token jika tersedia
 */
function optionalAuth(req, res, next) {
  const token = extractTokenFromRequest(req);
  if (token) {
    try {
      req.user = jwt.verify(token, getSigningKey(), { algorithms: ['HS256'], issuer: 'kasirparfum-v91' });
    } catch (_) {
      req.user = null;
    }
  }
  return next();
}

function isOwnerRole(role) {
  return role === 'Pemilik' || role === 'Administrator';
}

function isAdminOrOwnerRole(role) {
  return isOwnerRole(role) || role === 'Admin';
}

/**
 * Middleware khusus Pemilik / Administrator
 */
function requireOwner(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ status: 'error', message: 'Akses ditolak. Silakan login terlebih dahulu.' });
  }
  if (!isOwnerRole(req.user.role)) {
    return res.status(403).json({ status: 'error', message: 'Akses ditolak. Fitur ini khusus untuk Pemilik.' });
  }
  return next();
}

/**
 * Middleware khusus Admin atau Pemilik
 */
function requireAdminOrOwner(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ status: 'error', message: 'Akses ditolak. Silakan login terlebih dahulu.' });
  }
  if (!isAdminOrOwnerRole(req.user.role)) {
    return res.status(403).json({ status: 'error', message: 'Akses ditolak. Fitur ini khusus untuk Admin atau Pemilik.' });
  }
  return next();
}

module.exports = {
  signUserToken,
  setSessionCookie,
  clearSessionCookie,
  requireAuth,
  optionalAuth,
  isOwnerRole,
  isAdminOrOwnerRole,
  requireOwner,
  requireAdminOrOwner
};
