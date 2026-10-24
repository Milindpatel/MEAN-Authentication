const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const cors = require('cors');
const { usersRouter } = require('./routes/users');

const PUBLIC_DIR = path.join(__dirname, 'public');

function createApp(config) {
  const app = express();
  app.disable('x-powered-by');
  if (config.corsOrigins?.length) app.use(cors({ origin: config.corsOrigins }));
  app.use(express.json({ limit: '10kb' }));

  app.use('/users', usersRouter(config));
  app.use('/users', (req, res) => res.status(404).json({ success: false, msg: 'Not found' }));

  // Serve the built Angular app (npm run build) and let it handle client-side routes.
  app.use(express.static(PUBLIC_DIR));
  app.get('/{*path}', (req, res, next) => {
    const index = path.join(PUBLIC_DIR, 'index.html');
    if (!fs.existsSync(index)) return next();
    return res.sendFile(index);
  });

  app.use((req, res) => res.status(404).json({ success: false, msg: 'Not found' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ success: false, msg: 'Invalid JSON' });
    console.error(err);
    return res.status(500).json({ success: false, msg: 'Server error' });
  });

  return app;
}

module.exports = { createApp };
