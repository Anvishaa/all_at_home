require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const path = require('path');
const fs = require('fs');
const pool = require('./db');
const { expireStaleRequests } = require('./utils/expireRequests');

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const buildingRoutes = require('./routes/buildings');
const professionalRoutes = require('./routes/professional');
const directoryRoutes = require('./routes/directory');
const bookingRoutes = require('./routes/bookings');
const reviewRoutes = require('./routes/reviews');
const profileRoutes = require('./routes/profile');

const app = express();
const isProduction = process.env.NODE_ENV === 'production';

// Behind a hosting proxy, the real visitor IP is in a header.
// Rate limiting needs it, otherwise everyone looks like one visitor.
if (isProduction) app.set('trust proxy', 1);

// sets safe default security headers on every response
app.use(helmet());

// only needed when the frontend runs on a different origin than this server
if (process.env.CLIENT_URL) {
  app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
}

if (!isProduction) {
  app.use((req, res, next) => {
    console.log(req.method, req.originalUrl);
    next();
  });
}

app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'too many requests, try again later' },
});

// counts only failed attempts (status 400 and above), so normal use is never blocked
const attemptLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { error: 'too many attempts, try again in 15 minutes' },
});

app.get('/api/health', async (req, res) => {
  try {
    const result = await pool.query('SELECT now()');
    res.json({ ok: true, time: result.rows[0].now });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false });
  }
});

app.use('/api', apiLimiter);
app.use('/api/auth/login', attemptLimiter);
app.use('/api/auth/signup', attemptLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/buildings', buildingRoutes);
app.use('/api/professional', professionalRoutes);
app.use('/api/directory', directoryRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/profile', profileRoutes);

// Any /api path that matched nothing above: answer in JSON, not an HTML page.
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'not found' });
});

// Serve the built React app (client/dist) if it exists.
// Same origin as the API, so cookies and CORS need no special setup.
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  // any other GET (like /directory or /admin) gets index.html, and React Router shows the right page
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Catches errors thrown by middleware, like a broken JSON body or a body that is too big.
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'request too large' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'invalid JSON' });
  }
  console.error(err);
  res.status(500).json({ error: 'something went wrong' });
});

app.listen(process.env.PORT, () => {
  console.log(`Server running on port ${process.env.PORT}`);
});

// Cancels requests nobody accepted before their start time.
// The bookings routes also do this on every request, so nothing depends on this timer alone.
setInterval(() => {
  expireStaleRequests(pool).catch((err) => console.error(err));
}, 60 * 1000);

