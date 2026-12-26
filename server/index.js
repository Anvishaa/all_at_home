require('dotenv').config();
const express = require('express');
const cors = require('cors');
const pool = require('./db');

const app = express();

const cookieParser = require('cookie-parser');
const authRoutes = require('./routes/auth');

app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));

app.use(express.json());

app.get('/api/health', async (req, res) => {
  const result = await pool.query('SELECT now()');
  res.json({ ok: true, time: result.rows[0].now });
});

app.listen(process.env.PORT, () => {
  console.log(`Server running on port ${process.env.PORT}`);
});


// auth
// app.use(express.json());
app.use(cookieParser());
app.use('/api/auth', authRoutes);