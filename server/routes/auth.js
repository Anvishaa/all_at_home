const express = require('express');
const bcrypt = require('bcrypt');
const pool = require('../db');
const requireAuth = require('../middleware/requireAuth');
const { setAuthCookie, clearAuthCookie } = require('../utils/authCookie');

const router = express.Router();

// A wrong email should take as long to reject as a wrong password,
// otherwise the response time reveals which emails are registered.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

// Turns anything the client sent into a trimmed string ('' if it was not text).
const text = (value) => (typeof value === 'string' ? value.trim() : '');

router.post('/signup', async (req, res) => {
  const name = text(req.body.name);
  const email = text(req.body.email).toLowerCase();
  const phone = text(req.body.phone);
  const role = text(req.body.role);
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const flat = text(req.body.flat);
  const wing = text(req.body.wing);
  const residencyType = text(req.body.residencyType);
  const profession = text(req.body.profession);
  const buildingId = parseInt(req.body.buildingId, 10);

  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'name, email, password and role are required' });
  }
  if (!['resident', 'professional'].includes(role)) {
    return res.status(400).json({ error: 'role must be resident or professional' });
  }
  if (name.length > 100) {
    return res.status(400).json({ error: 'name is too long' });
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'enter a valid email address' });
  }
  if (phone && !/^[0-9+\-\s]{7,15}$/.test(phone)) {
    return res.status(400).json({ error: 'enter a valid phone number' });
  }
  // bcrypt only looks at the first 72 bytes, so longer passwords are refused
  if (password.length < 8 || password.length > 72) {
    return res.status(400).json({ error: 'password must be 8 to 72 characters' });
  }
  if (role === 'resident') {
    if (Number.isNaN(buildingId) || !flat || !residencyType) {
      return res.status(400).json({ error: 'building, flat and owner/tenant are required for residents' });
    }
    if (flat.length > 20 || wing.length > 20) {
      return res.status(400).json({ error: 'wing or flat is too long' });
    }
  }
  if (role === 'professional') {
    if (!profession) {
      return res.status(400).json({ error: 'profession is required for professionals' });
    }
    if (profession.length > 60) {
      return res.status(400).json({ error: 'profession is too long' });
    }
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const passwordHash = await bcrypt.hash(password, 10);
    const userResult = await client.query(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, role`,
      [name, email, phone || null, passwordHash, role]
    );
    const user = userResult.rows[0];

    if (role === 'resident') {
      await client.query(
        `INSERT INTO residents (user_id, building_id, flat, wing, residency_type)
         VALUES ($1, $2, $3, $4, $5)`,
        [user.id, buildingId, flat, wing || null, residencyType]
      );
    } else {
      await client.query(
        'INSERT INTO professionals (user_id, profession) VALUES ($1, $2)',
        [user.id, profession]
      );
    }

    await client.query('COMMIT');
    res.status(201).json(user);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      return res.status(409).json({ error: 'email already registered' });
    }
    if (err.code === '23503') {
      return res.status(400).json({ error: 'that building does not exist' });
    }
    if (err.code === '23514') {
      return res.status(400).json({ error: 'one of the values is not allowed' });
    }
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  } finally {
    client.release();
  }
});

router.post('/login', async (req, res) => {
  const email = text(req.body.email).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  try {
    const result = await pool.query(
      'SELECT id, name, email, password_hash FROM users WHERE email = $1',
      [email]
    );
    const user = result.rows[0];
    const ok = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);

    if (!user || !ok) {
      return res.status(401).json({ error: 'invalid email or password' });
    }

    setAuthCookie(res, user.id);
    res.json({ id: user.id, name: user.name, email: user.email });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
});

router.post('/logout', (req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.role, r.status AS "residentStatus"
       FROM users u
       LEFT JOIN residents r ON r.user_id = u.id
       WHERE u.id = $1`,
      [req.userId]
    );
    if (!result.rows[0]) {
      return res.status(401).json({ error: 'user not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'something went wrong' });
  }
});

module.exports = router;
