const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/user');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Accepts "Authorization: JWT <token>" (what the client sends) or "Bearer <token>". */
function getToken(headers) {
  const [scheme, token] = String(headers.authorization || '').split(' ');
  return /^(JWT|Bearer)$/i.test(scheme) && token ? token : null;
}

function usersRouter(config) {
  const router = express.Router();

  // Requires a valid token for a user that still exists; sets req.user.
  async function requireAuth(req, res, next) {
    const token = getToken(req.headers);
    if (!token) return res.status(401).json({ success: false, msg: 'Unauthorized' });
    let payload;
    try {
      payload = jwt.verify(token, config.secret, { algorithms: ['HS256'] });
    } catch {
      return res.status(401).json({ success: false, msg: 'Unauthorized' });
    }
    const user = await User.findById(payload.sub);
    if (!user) return res.status(401).json({ success: false, msg: 'Unauthorized' });
    req.user = user;
    return next();
  }

  router.post('/register', async (req, res) => {
    const { name, email, username, password } = req.body || {};
    if (!email || !username || !password) {
      return res.status(400).json({ success: false, msg: 'Please fill in all fields' });
    }
    if (!EMAIL_RE.test(String(email))) {
      return res.status(400).json({ success: false, msg: 'Please use a valid email' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ success: false, msg: 'Password must be at least 8 characters' });
    }
    if (await User.exists({ username: String(username).trim() })) {
      return res.status(409).json({ success: false, msg: 'Username is already taken' });
    }
    try {
      await User.create({
        name: name == null ? undefined : String(name),
        email: String(email),
        username: String(username),
        password: String(password),
      });
    } catch (err) {
      if (err.name === 'ValidationError') return res.status(400).json({ success: false, msg: err.message });
      if (err.code === 11000) return res.status(409).json({ success: false, msg: 'Username is already taken' });
      throw err;
    }
    return res.status(201).json({ success: true, msg: 'User registered' });
  });

  router.post('/authenticate', async (req, res) => {
    const { username, password } = req.body || {};
    const user = username ? await User.findOne({ username: String(username).trim() }) : null;
    // Same answer for an unknown user and a wrong password, so usernames can't be probed.
    if (!user || !password || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, msg: 'Wrong username or password' });
    }
    // Only the user id goes in the token -- never the user document or password hash.
    const token = jwt.sign({ sub: user.id }, config.secret, {
      algorithm: 'HS256',
      expiresIn: config.tokenExpiresIn,
    });
    return res.json({ success: true, token: `JWT ${token}`, user: user.toPublic() });
  });

  router.get('/profile', requireAuth, (req, res) => res.json({ user: req.user.toPublic() }));

  return router;
}

module.exports = { usersRouter, getToken };
