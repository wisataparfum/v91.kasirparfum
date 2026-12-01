require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const apiRoutes = require('./routes/api');

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        scriptSrc: ["'self'"],
        scriptSrcAttr: ["'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        connectSrc: ["'self'"],
        frameSrc: ["'none'"],
        upgradeInsecureRequests: null
      }
    }
  })
);
app.use(
  cors({
    origin: (process.env.CORS_ORIGIN || '').split(',').map(origin => origin.trim()).filter(origin => /^https?:\/\//.test(origin))
  })
);
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    app: 'v91.kasirparfum-backend',
    env: process.env.VERCEL ? 'vercel-serverless' : 'node-server',
    supabaseConfigured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
    timestamp: new Date().toISOString()
  });
});

app.disable('x-powered-by');
if (process.env.VERCEL) app.set('trust proxy', 1);
app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
}, apiRoutes);
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use((err, _req, res, _next) => {
  console.error('[ServerError]', err);
  res.status(500).json({
    status: 'error',
    message: 'Terjadi kesalahan internal pada server.'
  });
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`[v91.kasirparfum] Backend Node.js berjalan di http://localhost:${PORT}`);
  });
}

module.exports = app;
