const crypto = require('node:crypto');

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production');
}

module.exports = {
  port: Number(process.env.PORT) || 3000,
  database: process.env.DATABASE_URL || 'mongodb://127.0.0.1:27017/meanauth',
  // Development fallback: a random secret per start (everyone is logged out on restart).
  secret: process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex'),
  tokenExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  // Comma-separated list of origins allowed to call the API from a browser (empty = same origin only).
  corsOrigins: (process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
};
